"""
Konfigurasi pipeline peta cuaca GFS.

Semua yang bisa disetel ada di berkas ini. Berkas lain tidak menyimpan angka
atau alamat folder sendiri, jadi tidak ada path yang perlu disunting di tempat
lain waktu repo ini dipindah atau diganti nama.
"""
from pathlib import Path

# ---------------------------------------------------------------------------
# PATH. Dihitung dari letak berkas ini, bukan ditulis tangan.
#
#   config.py ada di  <akar>/backend/pipeline/config.py
#   parents[0] = pipeline, parents[1] = backend, parents[2] = akar repo
#
# Keluaran mendarat di dalam frontend, sebab yang diterbitkan GitHub Pages
# memang folder frontend. Kalau keluaran ditaruh di luar sana, petanya tidak
# akan pernah menemukannya.
# ---------------------------------------------------------------------------
AKAR = Path(__file__).resolve().parents[2]
RAW_DIR = AKAR / "backend" / "data" / "raw"          # GRIB mentah, sementara
OUTPUT_DIR = AKAR / "frontend" / "data" / "output" / "gfs"   # PNG + catalog.json

for _d in (RAW_DIR, OUTPUT_DIR):
    _d.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------------
# Domain data. Sengaja LEBIH LUAS dari daerah yang terlihat di peta, supaya
# waktu peta digeser tepi datanya tidak pernah kelihatan.
#
# Angka ini dipakai dua kali, waktu meminta potongan ke NOMADS dan waktu
# menulis batas gambar ke catalog.json. Dua duanya membaca dari sini, jadi
# tidak mungkin berbeda.
# ---------------------------------------------------------------------------
REGION = {
    "left_lon": 62.0,     # 62 BT, Laut Arab
    "right_lon": 180.0,   # 180 BT, batas antimeridian
    "top_lat": 33.0,      # 33 LU
    "bottom_lat": -33.0,  # 33 LS
}

# ---------------------------------------------------------------------------
# Model GFS milik NOAA/NCEP, kisi 0,25 derajat.
#
# Run terbit empat kali sehari pada 00, 06, 12, dan 18 UTC, dan berkasnya baru
# lengkap sekitar 3,5 sampai 5 jam sesudah jam run itu. JEDA_JAM memakai angka
# aman 5. Kalau diperkecil, permintaan ke NOMADS akan dijawab 404 sebab
# berkasnya memang belum terbit, bukan karena kodenya salah.
# ---------------------------------------------------------------------------
GFS = {
    "resolution": "0p25",
    "run_hours": [0, 6, 12, 18],
    "availability_lag_hours": 5,
    "filter_url": "https://nomads.ncep.noaa.gov/cgi-bin/filter_gfs_0p25.pl",
}

# Langkah prakiraan yang diambil, dalam jam. PER JAM untuk 48 jam pertama,
# supaya panel kota dan slider mengikuti jam nyata, lalu tiap 3 jam sampai
# hari kelima. GFS memang menerbitkan berkas per jam sampai f120.
# 73 langkah. Per jam penuh sampai 120 jam (121 langkah) sengaja tidak dipakai,
# keluarannya hampir 1 GB, batas ukuran situs GitHub Pages.
# Dulu range(0, 121, 3).
FORECAST_STEPS = list(range(0, 49)) + list(range(51, 121, 3))

# Jeda minimum antar permintaan ke NOMADS, detik. NOMADS memblokir alamat yang
# meminta lebih dari sekitar 120 kali semenit, dan dengan langkah per jam
# pipeline ini membuat ratusan permintaan.
JEDA_PERMINTAAN = 0.6

# Daftar kota dan kabupaten yang deret prakiraannya disampel ke titik.json.
# Berkas yang sama dipakai kotak pencarian peta, jadi namanya selalu cocok.
TEMPAT_FILE = AKAR / "frontend" / "data" / "id_places.json"

# Lapisan yang disampel per kota, kunci LAYERS ke nama singkat di titik.json.
# Angin menghasilkan dua deret, "wind" (knot) dan "wdir" (derajat asal angin).
TITIK_VAR = {
    "temp_surface": "temp",
    "rain_surface": "rain",
    "wind_surface": "wind",
    "humidity_surface": "rh",
    "cloud_surface": "cloud",
    "pressure_surface": "pres",
    "storm_potential": "cape",
    "gust_surface": "gust",
    "visibility_surface": "vis",
    "ceiling_surface": "ceil",
}

# Bandara yang ikut disampel untuk informasi penerbangan, kode ICAO dan letak.
BANDARA_FILE = AKAR / "frontend" / "data" / "bandara.json"

# Kotak kisi untuk lokasi GPS. Seluruh nilai di kotak ini ditulis ke
# kisi_titik.bin, supaya peta bisa membaca prakiraan di titik mana pun di
# Indonesia, bukan cuma di 514 kota. Urutan barat, selatan, timur, utara.
KOTAK_GPS = (94.5, -11.5, 141.5, 6.5)

# ---------------------------------------------------------------------------
# Daftar parameter yang dimasak pipeline ini.
#
# Sembilan parameter GFS. Menambah parameter baru berarti menambah satu entri
# di sini, satu palet di render.py, dan satu legenda di frontend. Ketiganya
# dijelaskan di CLAUDE.md.
#
# Arti kuncinya:
#   var          nama variabel di GRIB NOMADS, huruf besar
#   grib_level   nama level seperti yang dipakai NOMADS
#   offset       ditambahkan ke nilai mentah, dipakai mengubah Kelvin ke Celsius
#   to_unit      pengali nilai mentah, dipakai mengubah satuan
#   filter_keys  penyaring tambahan kalau satu variabel punya beberapa versi
# ---------------------------------------------------------------------------
LAYERS = {
    "wind_surface": {
        "kind": "vector",                 # butuh dua komponen, timur barat dan utara selatan
        "u_var": "UGRD",
        "v_var": "VGRD",
        "grib_level": "10_m_above_ground",
        "level_label": "surface",
        # Rentang pengemasan nilai ke 0 sampai 255 di PNG data, satuan m/s.
        "unscale": [-40.0, 40.0],
    },
    "rain_surface": {
        "kind": "scalar",
        "var": "PRATE",                   # laju hujan permukaan, kg m-2 s-1
        "grib_level": "surface",
        "level_label": "surface",
        "to_unit": 3600.0,                # kg m-2 s-1 ke mm per jam
        "units": "mm/jam",
        # PRATE punya dua versi sejak f003, sesaat dan rata rata. Ambil yang sesaat.
        "filter_keys": {"stepType": "instant"},
    },
    "rain_accum_surface": {
        "kind": "scalar",                 # akumulasi 24 jam, satu bingkai per tanggal
        "var": "PRATE",
        "grib_level": "surface",
        "level_label": "surface",
        "units": "mm/hari",
        "filter_keys": {"stepType": "instant"},
    },
    "temp_surface": {
        "kind": "scalar",
        "var": "TMP",
        "grib_level": "2_m_above_ground",
        "level_label": "surface",
        "offset": -273.15,                # Kelvin ke Celsius
        "units": "\u00b0C",
    },
    "humidity_surface": {
        "kind": "scalar",
        "var": "RH",
        "grib_level": "2_m_above_ground",
        "level_label": "surface",
        "units": "%",
    },
    "cloud_surface": {
        "kind": "scalar",
        "var": "TCDC",
        "grib_level": "entire_atmosphere",
        "level_label": "surface",
        "units": "%",
        "filter_keys": {"stepType": "instant"},
    },
    "pressure_surface": {
        "kind": "scalar",
        "var": "PRMSL",
        "grib_level": "mean_sea_level",
        "level_label": "surface",
        "to_unit": 0.01,                  # Pascal ke hektopascal
        "units": "hPa",
    },
    "storm_potential": {
        "kind": "scalar",
        "var": "CAPE",                    # energi labil, bahan bakar badai
        "grib_level": "surface",
        "level_label": "surface",
        "units": "J/kg",
    },
    # --- Penerbangan ---
    "gust_surface": {
        "kind": "scalar",
        "var": "GUST",                    # hembusan angin permukaan, m/s
        "grib_level": "surface",
        "level_label": "surface",
        "to_unit": 1.943844,              # m/s ke knot, satuan baku penerbangan
        "units": "knot",
    },
    "visibility_surface": {
        "kind": "scalar",
        "var": "VIS",                     # jarak pandang, meter
        "grib_level": "surface",
        "level_label": "surface",
        "to_unit": 0.001,                 # meter ke kilometer
        "units": "km",
    },
    "ceiling_surface": {
        "kind": "scalar",
        "var": "HGT",                     # tinggi dasar awan terendah yang menutup langit
        "grib_level": "cloud_ceiling",
        "level_label": "surface",
        "to_unit": 3.28084,               # meter ke kaki, satuan baku penerbangan
        "units": "ft",                    # sel tanpa plafon kosong (NaN), artinya langit terbuka
    },
    "cin_surface": {
        "kind": "scalar",
        "var": "CIN",                     # penahan naiknya udara, nilainya negatif
        "grib_level": "surface",
        "level_label": "surface",
        "units": "J/kg",
    },
}
