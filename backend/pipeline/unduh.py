"""
Zona 1, mengambil data GFS dari NOMADS.

NOMADS menyediakan penyaring yang memotong berkas global menjadi hanya
variabel dan wilayah yang diminta. Hasilnya ratusan kilobita, bukan ratusan
megabita, jadi satu langkah prakiraan turun dalam hitungan detik.
"""
from __future__ import annotations

import datetime as dt
import time
from pathlib import Path

import requests

from .config import GFS, JEDA_PERMINTAAN, REGION, RAW_DIR

_terakhir = 0.0   # waktu permintaan terakhir ke NOMADS, untuk penjeda


def run_terbaru(sekarang_utc: dt.datetime | None = None) -> dt.datetime:
    """Run GFS terbaru yang kemungkinan besar sudah terbit.

    Jam sekarang dimundurkan sejauh jeda rilis, lalu dibulatkan turun ke jam
    run terdekat. Tanpa pemunduran itu, permintaan akan menodong run yang
    berkasnya belum selesai diunggah dan dijawab 404.
    """
    now = sekarang_utc or dt.datetime.now(dt.timezone.utc)
    calon = now - dt.timedelta(hours=GFS["availability_lag_hours"])
    jam_run = sorted(GFS["run_hours"], reverse=True)
    hari = calon.replace(minute=0, second=0, microsecond=0)
    for h in jam_run:
        if calon.hour >= h:
            return hari.replace(hour=h)
    # Belum lewat run 00Z hari ini, jadi yang terbaru 18Z kemarin.
    kemarin = hari - dt.timedelta(days=1)
    return kemarin.replace(hour=max(jam_run))


def susun_alamat(run: dt.datetime, fstep: int, grib_level: str, nama_var: list[str]) -> str:
    """Susun alamat NOMADS untuk satu langkah prakiraan."""
    ymd = run.strftime("%Y%m%d")
    cc = run.strftime("%H")
    params = {
        "file": f"gfs.t{cc}z.pgrb2.0p25.f{fstep:03d}",
        "subregion": "",
        "leftlon": REGION["left_lon"],
        "rightlon": REGION["right_lon"],
        "toplat": REGION["top_lat"],
        "bottomlat": REGION["bottom_lat"],
        "dir": f"/gfs.{ymd}/{cc}/atmos",
    }
    params[f"lev_{grib_level}"] = "on"
    for v in nama_var:
        params[f"var_{v}"] = "on"
    query = "&".join(f"{k}={requests.utils.quote(str(v), safe='')}" for k, v in params.items())
    return f"{GFS['filter_url']}?{query}"


def unduh_grib(run: dt.datetime, fstep: int, grib_level: str, nama_var: list[str],
               tujuan: Path | None = None, timeout: int = 120) -> Path:
    """Unduh satu berkas GRIB dan kembalikan letaknya.

    Melempar RuntimeError kalau jawabannya bukan GRIB. Itu yang terjadi waktu
    run yang diminta belum terbit, dan pesan galatnya sengaja menyebut run dan
    langkah mana supaya sebabnya langsung kelihatan.
    """
    url = susun_alamat(run, fstep, grib_level, nama_var)
    if tujuan is None:
        tujuan = RAW_DIR / f"gfs_{run:%Y%m%d_%H}_f{fstep:03d}_{grib_level}.grib2"

    global _terakhir
    for coba in range(4):
        tunggu = JEDA_PERMINTAAN - (time.monotonic() - _terakhir)
        if tunggu > 0:
            time.sleep(tunggu)
        _terakhir = time.monotonic()
        try:
            resp = requests.get(url, timeout=timeout)
        except requests.RequestException:
            if coba == 3:
                raise
            time.sleep(5 * (coba + 1))
            continue
        # 429 dan 5xx itu NOMADS sibuk, bukan run yang belum terbit. Diulang.
        if resp.status_code == 429 or resp.status_code >= 500:
            if coba == 3:
                resp.raise_for_status()
            time.sleep(10 * (coba + 1))
            continue
        break
    resp.raise_for_status()
    isi = resp.content
    # Berkas GRIB2 selalu diawali empat huruf GRIB.
    if not isi.startswith(b"GRIB"):
        cuplikan = isi[:200].decode("utf-8", "replace")
        raise RuntimeError(
            f"Jawaban bukan GRIB. Run {run:%Y-%m-%d %HZ} langkah f{fstep:03d} "
            f"kemungkinan belum terbit. Cuplikan jawaban: {cuplikan!r}"
        )
    tujuan.write_bytes(isi)
    return tujuan


if __name__ == "__main__":
    r = run_terbaru()
    print(f"Run GFS terbaru yang diperkirakan sudah terbit: {r:%Y-%m-%d %H:%M UTC}")
    p = unduh_grib(r, fstep=0, grib_level="2_m_above_ground", nama_var=["TMP"])
    print(f"Terunduh: {p.name}  ({p.stat().st_size / 1024:.1f} KB)")
