"""
Penjalan pipeline, dari mengunduh sampai menulis catalog.json.

Jalankan dari akar repo:

    python3 -m backend.pipeline.run

Tidak ada path yang perlu disunting. Letak folder dihitung sendiri dari posisi
berkas ini, lihat config.py.
"""
from __future__ import annotations

import datetime as dt
import json

import numpy as np

from .config import FORECAST_STEPS, LAYERS, OUTPUT_DIR, RAW_DIR, TEMPAT_FILE, TITIK_VAR
from .render import baca_skalar, olah_angin, olah_skalar, tulis_bingkai_skalar
from .unduh import run_terbaru, unduh_grib


def nama_variabel(lapisan: dict) -> list[str]:
    """Variabel GRIB yang perlu diminta untuk satu lapisan."""
    if lapisan["kind"] == "vector":
        return [lapisan["u_var"], lapisan["v_var"]]
    return [lapisan["var"]]


def bersihkan(kunci: str) -> None:
    """Hapus keluaran lama milik satu lapisan.

    Tanpa ini, bingkai dari run kemarin ikut terbawa ke catalog.json dan
    slidernya berisi campuran dua run.
    """
    for p in OUTPUT_DIR.glob(f"{kunci}_*"):
        p.unlink()


def olah_lapisan_biasa(kunci: str, run: dt.datetime, langkah: list[int],
                       tempat: list[dict] | None = None) -> list[dict]:
    """Unduh dan olah seluruh langkah prakiraan untuk satu lapisan."""
    lapisan = LAYERS[kunci]
    nama_titik = TITIK_VAR.get(kunci)
    if not nama_titik:
        tempat = None
    hasil: list[dict] = []
    for fstep in langkah:
        try:
            grib = unduh_grib(run, fstep, lapisan["grib_level"], nama_variabel(lapisan))
            if lapisan["kind"] == "vector":
                ket = olah_angin(grib, kunci, run, fstep, tempat=tempat)
                angka = f"maksimum {ket['speed_knots_max']} knot"
            else:
                ket = olah_skalar(grib, kunci, run, fstep, tempat=tempat, nama_titik=nama_titik)
                angka = f"maksimum {ket['value_max']} {ket['units']}"
            grib.unlink(missing_ok=True)
        except Exception as e:
            # Satu langkah yang gagal tidak boleh menjatuhkan seluruh lapisan.
            # Yang paling sering terjadi, satu langkah belum terbit di NOMADS.
            print(f"  ! lewati f{fstep:03d}: {e}")
            continue
        hasil.append(ket)
        print(f"  f{fstep:03d}  {ket['valid_time']}  {angka}")
    return hasil


def olah_hujan_harian(kunci: str, run: dt.datetime, langkah: list[int]) -> list[dict]:
    """Akumulasi hujan 24 jam, satu bingkai per tanggal.

    Laju hujan tiap langkah dikalikan 3 jam lalu dijumlahkan per tanggal.
    Tanggal yang langkahnya belum genap delapan dilewati, sebab menyebutnya
    akumulasi harian padahal baru setengah hari itu menyesatkan.
    """
    lapisan = LAYERS[kunci]
    jumlah: dict[str, np.ndarray] = {}
    cacah: dict[str, int] = {}
    kisi = None
    for fstep in langkah:
        try:
            grib = unduh_grib(run, fstep, lapisan["grib_level"], [lapisan["var"]])
            nilai, kisi = baca_skalar(grib, lapisan.get("filter_keys"))
            nilai = nilai * 3600.0                 # kg m-2 s-1 ke mm per jam
            grib.unlink(missing_ok=True)
        except Exception as e:
            print(f"  ! lewati f{fstep:03d}: {e}")
            continue
        tanggal = (run + dt.timedelta(hours=fstep)).strftime("%Y-%m-%d")
        sumbangan = nilai * 3.0                    # mm selama selang 3 jam
        if tanggal in jumlah:
            jumlah[tanggal] += sumbangan
            cacah[tanggal] += 1
        else:
            jumlah[tanggal] = sumbangan
            cacah[tanggal] = 1

    hasil: list[dict] = []
    for tanggal in sorted(jumlah):
        if cacah[tanggal] < 8:
            print(f"  . {tanggal} belum genap 24 jam, dilewati")
            continue
        valid = dt.datetime.strptime(tanggal, "%Y-%m-%d").replace(tzinfo=dt.timezone.utc)
        ket = tulis_bingkai_skalar(jumlah[tanggal], kisi, kunci, run, valid,
                                   tanggal.replace("-", ""),
                                   tambahan={"period_hours": 24})
        hasil.append(ket)
        print(f"  {tanggal}  maksimum {ket['value_max']} mm")
    return hasil


def langkah_harian(run: dt.datetime, langkah: list[int]) -> list[int]:
    """Langkah yang menutup tanggal UTC penuh pertama sesudah jam run.

    Akumulasi dikelompokkan per tanggal dan butuh delapan langkah dalam satu
    tanggal. Dengan langkah 0 sampai 24 itu cuma terpenuhi run 00Z. Run 06,
    12, dan 18Z, tiga dari empat run sehari, tidak pernah punya tanggal yang
    genap, jadi lapisannya hilang diam diam. Karena itu langkahnya digeser ke
    tengah malam UTC berikutnya. Untuk run 00Z hasilnya tetap f000 sampai f021.
    """
    mulai = (24 - run.hour) % 24
    jumlah_hari = max(1, langkah[-1] // 24)
    return list(range(mulai, mulai + 24 * jumlah_hari, 3))


def susun_katalog(run: dt.datetime, per_lapisan: dict[str, list[dict]]) -> dict:
    """Susun catalog.json dari keterangan tiap bingkai.

    Bentuk berkas ini dibaca langsung oleh frontend. Nama kuncinya tidak boleh
    diganti, lihat CLAUDE.md.
    """
    katalog = {
        "generated_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "model": "GFS",
        "run_time": run.strftime("%Y-%m-%dT%H:00:00Z"),
        "region": None,
        "layers": {},
    }
    for kunci, bingkai in per_lapisan.items():
        if not bingkai:
            continue
        bingkai.sort(key=lambda m: m["valid_time"])
        if katalog["region"] is None:
            # Batas dibaca dari GRIB, bukan dari config, supaya gambarnya duduk
            # tepat di tempatnya walau NOMADS membulatkan tepi potongan.
            katalog["region"] = {"bounds": bingkai[0]["bounds"]}
        entri = {
            "kind": bingkai[0]["kind"],
            "level": bingkai[0]["level"],
            "units": bingkai[0]["units"],
            "frames": [],
        }
        if bingkai[0].get("unscale") is not None:
            entri["unscale"] = bingkai[0]["unscale"]
        for m in bingkai:
            b = {
                "valid_time": m["valid_time"],
                "forecast_step_hours": m["forecast_step_hours"],
                "preview_image": m["preview_image"],
            }
            for tambahan in ("data_image", "velocity_json", "speed_knots_max", "value_max"):
                if m.get(tambahan) is not None:
                    b[tambahan] = m[tambahan]
            entri["frames"].append(b)
        katalog["layers"][kunci] = entri
    return katalog


def tulis_titik(run: dt.datetime, tempat: list[dict], per_lapisan: dict[str, list[dict]]) -> int:
    """Tulis titik.json, deret prakiraan tiap kota untuk panel prakiraan di peta.

    Bentuknya
      times   daftar valid_time, ISO berakhiran Z, sama dengan bingkai peta
      places  [nama, lat, lon] per tempat, urutannya sama dengan id_places.json
      series  {nama_var: [[nilai per waktu] per tempat]}, None kalau langkahnya gagal
    Berkas ini tambahan. catalog.json tidak berubah bentuk sedikit pun.
    """
    times = [(run + dt.timedelta(hours=h)).strftime("%Y-%m-%dT%H:00:00Z") for h in FORECAST_STEPS]
    pos = {t: i for i, t in enumerate(times)}
    series: dict[str, list[list]] = {}
    for kunci, bingkai in per_lapisan.items():
        for m in bingkai:
            isi = m.pop("_titik", None)
            if not isi or m["valid_time"] not in pos:
                continue
            i = pos[m["valid_time"]]
            for nama, nilai in isi.items():
                deret = series.setdefault(nama, [[None] * len(times) for _ in tempat])
                for k, x in enumerate(nilai):
                    deret[k][i] = x
    keluaran = {
        "model": "GFS",
        "run_time": run.strftime("%Y-%m-%dT%H:00:00Z"),
        "generated_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "units": {"temp": "\u00b0C", "rain": "mm/jam", "wind": "knot", "wdir": "derajat",
                  "rh": "%", "cloud": "%", "pres": "hPa", "cape": "J/kg"},
        "times": times,
        "places": [[t["n"], t["lat"], t["lon"]] for t in tempat],
        "series": series,
    }
    (OUTPUT_DIR / "titik.json").write_text(json.dumps(keluaran, separators=(",", ":"), ensure_ascii=False))
    return len(series)


def main() -> None:
    run = run_terbaru()
    print("== Pipeline peta cuaca, model GFS ==")
    print(f"Run       : {run:%Y-%m-%d %HZ}")
    print(f"Langkah   : {FORECAST_STEPS[0]} sampai {FORECAST_STEPS[-1]} jam, "
          f"{len(FORECAST_STEPS)} langkah")
    print(f"Keluaran  : {OUTPUT_DIR}")

    tempat = json.loads(TEMPAT_FILE.read_text())
    per_lapisan: dict[str, list[dict]] = {}
    for kunci in LAYERS:
        print(f"\nLapisan {kunci}")
        bersihkan(kunci)
        if kunci == "rain_accum_surface":
            per_lapisan[kunci] = olah_hujan_harian(kunci, run, langkah_harian(run, FORECAST_STEPS))
        else:
            per_lapisan[kunci] = olah_lapisan_biasa(kunci, run, FORECAST_STEPS, tempat)

    # Ditulis SEBELUM katalog, sebab tulis_titik membuang kunci _titik dari
    # tiap bingkai, dan kunci itu tidak boleh ikut ke catalog.json.
    nvar = tulis_titik(run, tempat, per_lapisan)
    print(f"\ntitik.json ditulis, {len(tempat)} tempat, {nvar} deret per tempat.")

    katalog = susun_katalog(run, per_lapisan)
    (OUTPUT_DIR / "catalog.json").write_text(json.dumps(katalog, indent=2))

    jumlah = sum(len(v) for v in per_lapisan.values())
    print(f"\ncatalog.json ditulis, {len(katalog['layers'])} lapisan, {jumlah} bingkai.")
    print("Muat ulang halaman petanya.")

    # Folder GRIB mentah dikosongkan supaya tidak menumpuk antar run.
    for p in RAW_DIR.glob("*.grib2*"):
        p.unlink()


if __name__ == "__main__":
    main()
