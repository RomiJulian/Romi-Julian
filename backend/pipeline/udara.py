"""
Kualitas udara dan kebakaran.

Tiga hal di sini, semuanya di luar GFS:

1. Polutan CAMS (Copernicus/ECMWF) lewat Open-Meteo, tanpa kunci API.
   Diminta sebagai kisi titik kasar, lalu dihaluskan bilinear ke kisi GFS.
2. Indeks cuaca kebakaran Fosberg (FFWI), dihitung dari suhu, kelembapan,
   dan angin GFS yang sudah diunduh, hanya di daratan.
3. Titik panas satelit NASA FIRMS 48 jam, berkas CSV publik tanpa kunci,
   ditulis ke titik_panas.json.

Semua kegagalan di sini dilaporkan lalu dilewati. Polutan atau titik panas
yang tidak bisa diambil tidak boleh menjatuhkan prakiraan cuaca.
"""
from __future__ import annotations

import csv
import datetime as dt
import io
import json
import time

import numpy as np
import requests

from .config import (FIRMS_BERKAS, FIRMS_DASAR, JEDA_UDARA, KISI_UDARA_LANGKAH, KOTAK_TITIK_PANAS,
                     KOTAK_UDARA, LAYERS_UDARA, OPEN_METEO_UDARA, OUTPUT_DIR, UDARA_PER_PERMINTAAN)

AGEN = {"User-Agent": "langit-nusantara-pipeline/1.0"}


# ===========================================================================
#  POLUTAN CAMS
# ===========================================================================

def kisi_kasar() -> tuple[np.ndarray, np.ndarray]:
    """Lintang (utara ke selatan) dan bujur (barat ke timur) kisi permintaan."""
    b, s, t, u = KOTAK_UDARA
    d = KISI_UDARA_LANGKAH
    lat = np.round(np.arange(u, s - d / 2, -d), 4)
    lon = np.round(np.arange(b, t + d / 2, d), 4)
    return lat, lon


def _minta(params: dict, coba: int = 4) -> list:
    for k in range(coba):
        try:
            r = requests.get(OPEN_METEO_UDARA, params=params, headers=AGEN, timeout=120)
            if r.status_code == 429 or r.status_code >= 500:
                raise requests.HTTPError(f"HTTP {r.status_code}")
            r.raise_for_status()
            isi = r.json()
            return isi if isinstance(isi, list) else [isi]
        except (requests.RequestException, ValueError) as e:
            if k == coba - 1:
                raise
            tunggu = 5 * (k + 1)
            print(f"    ulang dalam {tunggu} detik ({e})")
            time.sleep(tunggu)
    return []


def ambil_udara() -> tuple[list[str], dict[str, np.ndarray], np.ndarray, np.ndarray]:
    """Unduh semua polutan untuk kisi kasar.

    Hasilnya waktu (ISO Z), {om_var: array [waktu, lintang, bujur]}, lintang,
    bujur. Nilai None dari Open-Meteo jadi NaN.
    """
    lat, lon = kisi_kasar()
    titik = [(a, o) for a in lat for o in lon]
    nama = [v["om_var"] for v in LAYERS_UDARA.values()]
    waktu: list[str] | None = None
    kumpulan: dict[str, list] = {n: [] for n in nama}
    for i in range(0, len(titik), UDARA_PER_PERMINTAAN):
        potong = titik[i:i + UDARA_PER_PERMINTAAN]
        jawab = _minta({
            "latitude": ",".join(f"{a:g}" for a, _ in potong),
            "longitude": ",".join(f"{o:g}" for _, o in potong),
            "hourly": ",".join(nama),
            "past_days": 1, "forecast_days": 5, "timezone": "GMT",
        })
        if len(jawab) != len(potong):
            raise RuntimeError(f"Open-Meteo menjawab {len(jawab)} titik untuk {len(potong)} permintaan")
        for j in jawab:
            jam = j["hourly"]
            if waktu is None:
                waktu = [w + ":00Z" for w in jam["time"]]       # "2026-12-18T00:00" -> ISO Z
            for n in nama:
                kumpulan[n].append([np.nan if x is None else float(x) for x in jam.get(n, [])])
        print(f"    {min(i + UDARA_PER_PERMINTAAN, len(titik))}/{len(titik)} titik")
        time.sleep(JEDA_UDARA)
    nt = len(waktu or [])
    data = {}
    for n in nama:
        arr = np.array(kumpulan[n], dtype="float32")              # [titik, waktu]
        data[n] = arr.T.reshape(nt, len(lat), len(lon))
    return waktu or [], data, lat, lon


def ke_kisi_gfs(kasar: np.ndarray, lat: np.ndarray, lon: np.ndarray, kisi: dict) -> np.ndarray:
    """Haluskan kisi kasar ke kisi GFS secara bilinear. Di luar kotak NaN.

    Kisi GFS sudah diarahkan, baris 0 utara dan kolom 0 barat, jadi hasilnya
    langsung bisa digambar dengan bounds katalog.
    """
    w, h = kisi["width"], kisi["height"]
    glon = kisi["west"] + np.arange(w) * (kisi["east"] - kisi["west"]) / (w - 1)
    glat = kisi["north"] - np.arange(h) * (kisi["north"] - kisi["south"]) / (h - 1)
    d = KISI_UDARA_LANGKAH
    fx = (glon - lon[0]) / d                 # indeks pecahan kolom kasar
    fy = (lat[0] - glat) / d                 # indeks pecahan baris kasar
    okx = (fx >= 0) & (fx <= len(lon) - 1)
    oky = (fy >= 0) & (fy <= len(lat) - 1)
    x0 = np.clip(np.floor(fx).astype(int), 0, len(lon) - 2)
    y0 = np.clip(np.floor(fy).astype(int), 0, len(lat) - 2)
    tx = np.clip(fx - x0, 0, 1)[None, :]
    ty = np.clip(fy - y0, 0, 1)[:, None]
    a = kasar[np.ix_(y0, x0)]
    b = kasar[np.ix_(y0, x0 + 1)]
    c = kasar[np.ix_(y0 + 1, x0)]
    e = kasar[np.ix_(y0 + 1, x0 + 1)]
    hasil = (a * (1 - tx) * (1 - ty) + b * tx * (1 - ty) + c * (1 - tx) * ty + e * tx * ty).astype("float32")
    hasil[~oky, :] = np.nan
    hasil[:, ~okx] = np.nan
    return hasil


def pudar_tepi(kisi: dict, lebar: float = 1.5) -> np.ndarray:
    """Pengali kepekatan 0 sampai 1: penuh di dalam kotak, memudar lurus
    selebar `lebar` derajat ke tepinya. Tanpa ini lapisan polutan tampil
    sebagai persegi panjang bertepi tajam di tengah peta."""
    b, s, t, u = KOTAK_UDARA
    w, h = kisi["width"], kisi["height"]
    glon = kisi["west"] + np.arange(w) * (kisi["east"] - kisi["west"]) / (w - 1)
    glat = kisi["north"] - np.arange(h) * (kisi["north"] - kisi["south"]) / (h - 1)
    jx = np.clip(np.minimum(glon - b, t - glon) / lebar, 0, 1)
    jy = np.clip(np.minimum(glat - s, u - glat) / lebar, 0, 1)
    return (jy[:, None] * jx[None, :]).astype("float32")


# ===========================================================================
#  INDEKS CUACA KEBAKARAN FOSBERG
# ===========================================================================

def ffwi(suhu_c: np.ndarray, rh: np.ndarray, angin_kt: np.ndarray) -> np.ndarray:
    """Fosberg Fire Weather Index, 0 sampai 100.

    Fosberg (1978). Suhu dalam Fahrenheit, angin dalam mil per jam. Kadar
    air setimbang bahan bakar (EMC) dari suhu dan kelembapan, lalu redaman
    kelembapan eta, lalu dikali faktor angin. Makin kering, panas, dan
    berangin, makin tinggi.
    """
    T = suhu_c * 9.0 / 5.0 + 32.0
    H = np.clip(rh, 0, 100)
    W = angin_kt * 1.150779
    m = np.where(H < 10, 0.03229 + 0.281073 * H - 0.000578 * H * T,
        np.where(H <= 50, 2.22749 + 0.160107 * H - 0.01478 * T,
                 21.0606 + 0.005565 * H ** 2 - 0.00035 * H * T - 0.483199 * H))
    x = m / 30.0
    eta = 1 - 2 * x + 1.5 * x ** 2 - 0.5 * x ** 3
    return np.clip(eta * np.sqrt(1 + W ** 2) / 0.3002, 0, 100).astype("float32")


# ===========================================================================
#  TITIK PANAS NASA FIRMS
# ===========================================================================

def _keyakinan(nilai: str) -> str:
    """VIIRS menulis l/n/h, MODIS 0 sampai 100. Disatukan jadi l/n/h."""
    v = (nilai or "").strip().lower()
    if v in ("l", "low"):
        return "l"
    if v in ("h", "high"):
        return "h"
    if v in ("n", "nominal"):
        return "n"
    try:
        x = float(v)
    except ValueError:
        return "n"
    return "h" if x >= 80 else "n" if x >= 30 else "l"


def tulis_titik_panas() -> int:
    """Unduh titik panas 48 jam dan tulis titik_panas.json.

    Bentuk: {generated_at, jam, kolom, titik: [[lat, lon, frp, conf, sat, waktu, siang]]}.
    Waktu ISO 8601 berakhiran Z, aturan 5.
    """
    b, s, t, u = KOTAK_TITIK_PANAS
    titik, sumber = [], []
    for jalur in FIRMS_BERKAS:
        try:
            r = requests.get(f"{FIRMS_DASAR}/{jalur}", headers=AGEN, timeout=120)
            r.raise_for_status()
        except requests.RequestException as e:
            print(f"  ! lewati {jalur.split('/')[-1]}: {e}")
            continue
        n0 = len(titik)
        for baris in csv.DictReader(io.StringIO(r.text)):
            try:
                lat, lon = float(baris["latitude"]), float(baris["longitude"])
            except (KeyError, ValueError):
                continue
            if not (s <= lat <= u and b <= lon <= t):
                continue
            jm = baris.get("acq_time", "0000").zfill(4)
            waktu = f"{baris.get('acq_date', '')}T{jm[:2]}:{jm[2:]}:00Z"
            try:
                frp = round(float(baris.get("frp") or 0), 1)
            except ValueError:
                frp = 0.0
            titik.append([round(lat, 4), round(lon, 4), frp, _keyakinan(baris.get("confidence", "")),
                          baris.get("satellite", ""), waktu, baris.get("daynight", "") == "D"])
        sumber.append(jalur.split("/")[-1])
        print(f"  {jalur.split('/')[-1]}: {len(titik) - n0} titik di kotak")
    if not sumber:
        return -1
    titik.sort(key=lambda x: x[5], reverse=True)
    (OUTPUT_DIR / "titik_panas.json").write_text(json.dumps({
        "generated_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "jam": 48, "sumber": sumber,
        "kolom": ["lat", "lon", "frp_mw", "keyakinan", "satelit", "waktu", "siang"],
        "titik": titik,
    }, separators=(",", ":")))
    return len(titik)
