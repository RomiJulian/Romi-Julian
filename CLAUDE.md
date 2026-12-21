# Petunjuk untuk Claude Code

Repo ini situs cuaca interaktif. Peta dan antarmukanya sudah jadi dan tidak
perlu dibangun ulang. Yang dikerjakan di sini hampir selalu pipeline yang
menyiapkan datanya, atau tampilan peta.

Berkas ini berisi kontrak antara pipeline dan peta. Sebagian besar kesalahan
di repo ini tidak memunculkan pesan galat, petanya cuma diam atau salah
gambar, jadi aturan di bawah bukan anjuran.

## Peta folder

```
backend/pipeline/config.py   semua yang bisa disetel, domain, langkah, parameter
backend/pipeline/unduh.py    Zona 1, mengambil GRIB dari NOMADS
backend/pipeline/render.py   Zona 2, GRIB jadi gambar, palet ada di sini
backend/pipeline/run.py      penjalan, menulis catalog.json
backend/pipeline/udara.py    polutan CAMS (Open-Meteo), indeks kebakaran, titik panas FIRMS
frontend/index.html          Beranda, ringkasan data dan kartu parameter
frontend/peta.html           kerangka antarmuka peta
frontend/data.html           dasbor pembaca: ringkasan, peringatan, kota, bandara, parameter
frontend/data.js             isi dasbor Data, dibaca dari titik.json dan catalog.json
frontend/akun.html           profil pemilik dan parameter favorit
frontend/prakiraan.js        panel prakiraan kota, menu parameter, lonceng, titik panas
frontend/situs.js            nama situs, menu kanan atas, keterangan parameter
frontend/situs.css           gaya Beranda, Data, Akun, dan menu
frontend/app.js              peta, panel, slider, legenda
frontend/style.css           seluruh gaya
frontend/data/output/gfs/    keluaran pipeline, TIDAK ikut repo
dev_server.py                server lokal anti-cache
.github/workflows/           penjadwal dan penerbit
```

## Menjalankan

Selalu dari akar repo, dan selalu dengan bentuk ini.

```
python3 -m backend.pipeline.run
```

Tidak ada path yang boleh ditulis tangan di kode. `config.py` menghitung letak
akar repo dari posisi berkasnya sendiri, dan semua folder diturunkan dari situ.
Kalau sebuah perubahan menuntut path baru, turunkan dari `AKAR`, jangan menulis
alamat mutlak dan jangan memakai `os.getcwd()`.

Melihat hasilnya, `python3 dev_server.py` lalu buka `http://127.0.0.1:8090`.
Berandanya di `/`, petanya di `/peta.html`.
Servernya mengirim `Cache-Control: no-store`, jadi cukup muat ulang biasa. Port
lain dengan menyebutnya, `python3 dev_server.py 8123`. Itu perlu kalau mesinnya
dipakai bersama dan port bawaannya sudah dipegang orang lain.

## Lingkungan, dan satu galat yang pasti muncul

Repo ini dijalankan di Debian. Sejak Debian 12, `pip install` ke Python sistem
DITOLAK dengan pesan `externally-managed-environment`. Itu bukan kerusakan dan
bukan izin yang kurang.

Jawabannya SELALU lingkungan Python terpisah.

```
python3 -m venv ~/venv-praktikum
source ~/venv-praktikum/bin/activate
python3 -m pip install -r backend/requirements.txt
```

Jangan pernah menyarankan `--break-system-packages`, dan jangan menyarankan
`sudo pip`. Dua duanya menambal gejala dengan merusak Python milik sistem, dan
di mesin yang dipakai bersama akibatnya menimpa semua orang.

Venv sengaja dibuat DI LUAR repo supaya tidak ikut terbawa dan tidak perlu
diurus `.gitignore`. Sesudah aktif, prompt terminal berawalan
`(venv-praktikum)`. Kalau awalan itu tidak ada, venv-nya belum aktif, dan
itu sebab paling sering dari pesan `ModuleNotFoundError`.

## Kontrak data

Peta membaca satu berkas, `frontend/data/output/gfs/catalog.json`. Bentuknya
begini, dan nama kuncinya tidak boleh diganti.

```json
{
  "generated_at": "2026-12-01T07:12:44Z",
  "model": "GFS",
  "run_time": "2026-12-01T00:00:00Z",
  "region": { "bounds": [62.0, -33.0, 180.0, 33.0] },
  "layers": {
    "temp_surface": {
      "kind": "scalar",
      "level": "surface",
      "units": "°C",
      "frames": [
        {
          "valid_time": "2026-12-01T00:00:00Z",
          "forecast_step_hours": 0,
          "preview_image": "temp_surface_20261201_00_f000_preview.webp",
          "value_max": 38.31
        }
      ]
    }
  }
}
```

Lapisan angin membawa tiga kunci tambahan di tiap bingkai, `data_image`,
`velocity_json`, dan `speed_knots_max`, serta `unscale` di tingkat lapisan.

Catatan penting soal `bounds`. Urutannya **barat, selatan, timur, utara**, dan
nilainya WAJIB dibaca dari GRIB, bukan disalin dari `REGION` di config. Dua
duanya biasanya sama, tapi NOMADS kadang membulatkan tepi potongan, dan selisih
seperempat derajat sudah cukup membuat gambar meleset dari daratannya.

## Enam aturan yang kalau dilanggar tidak memunculkan galat

1. **Baris 0 gambar harus lintang paling utara, kolom 0 harus bujur paling
   barat.** Kalau terbalik, petanya tercermin dan tidak ada yang memberi tahu.
   `render.py` punya `_arahkan()` yang mengurus ini, pakai itu.
2. **Gambar harus proyeksi persegi panjang biasa**, satu derajat sama lebarnya
   di mana saja. Jangan pernah memproyeksikan ulang di pipeline, peta yang
   mengurus itu.
3. **Sel tanpa data harus tembus pandang**, alfa nol, bukan hitam dan bukan
   nol. Kalau diisi nol, laut dan daratan kosong tergambar sebagai nilai
   terendah palet, dan itu kebohongan yang kelihatan meyakinkan.
4. **Palet di `render.py` harus sama dengan legenda di `frontend/app.js`.**
   Kalau beda, legendanya berbohong soal petanya. Dua duanya wajib disunting
   bersamaan.
5. **Waktu selalu ISO 8601 berakhiran Z**, dalam UTC. Peta yang mengubahnya ke
   WIB. Menulis waktu lokal di katalog membuat slidernya bergeser tujuh jam.
6. **Nama berkas gambar harus persis seperti yang tertulis di katalog.** Peta
   menyusun alamatnya dari situ, jadi berkas yang ada tapi namanya beda sama
   saja dengan tidak ada.

## Menambah parameter baru

Tiga tempat, dan ketiganya wajib, kalau salah satu terlewat hasilnya diam.

1. `backend/pipeline/config.py`, satu entri baru di `LAYERS`. Isi `var` dan
   `grib_level` dengan nama yang dipakai NOMADS, bukan nama panjangnya.
2. `backend/pipeline/render.py`, satu palet baru, lalu daftarkan di `PALET`.
   Titik hentinya wajib urut menaik.
3. `frontend/app.js`, legenda untuk parameter itu, dan `frontend/peta.html`,
   satu tombol di panel parameter dengan `data-layer` yang sama persis dengan
   kunci di `LAYERS`. Tambahkan juga keterangannya di `PARAMETER` pada
   `frontend/situs.js` supaya muncul di Beranda dan halaman Data.

Tombol yang parameternya belum ada datanya otomatis diredupkan oleh peta, jadi
tombol baru akan terlihat mati sampai pipeline dijalankan.

## Sumber data

GFS milik NOAA/NCEP lewat penyaring NOMADS, kisi 0,25 derajat. Run terbit
empat kali sehari, 00, 06, 12, dan 18 UTC, dan berkasnya baru lengkap sekitar
lima jam sesudahnya. Meminta run yang belum terbit dijawab bukan GRIB, dan
`unduh.py` melempar galat yang menyebut run serta langkah mana.

Selain NOMADS ada dua sumber lain, keduanya publik tanpa kunci: Open-Meteo
(`air-quality-api.open-meteo.com`, polutan CAMS) dan NASA FIRMS
(`firms.modaps.eosdis.nasa.gov`, titik panas). Lihat bagian Kualitas udara
dan kebakaran.

Tidak ada kunci API dan tidak ada sandi di mana pun di repo ini. Kalau sebuah
perubahan tampak menuntutnya, berhenti dan tanyakan dulu.

## Prakiraan kota, titik.json

Selain gambar, pipeline menulis `frontend/data/output/gfs/titik.json`, deret
prakiraan per jam untuk 514 kota dan kabupaten dari
`frontend/data/id_places.json`. Nilainya diambil dari sel kisi terdekat,
memakai array yang sama dengan gambar peta, jadi angkanya tidak mungkin
berbeda dari warnanya. Lapisan yang disampel diatur `TITIK_VAR` di config.

Bentuknya `times` (ISO Z), `places` ([nama, lat, lon]), dan
`series[nama][tempat][waktu]`. Ini berkas TAMBAHAN, catalog.json tidak
berubah bentuk. Bingkai membawa kunci sementara `_titik` dari render.py, dan
`tulis_titik()` membuangnya sebelum katalog disusun, jadi panggilan itu harus
tetap di depan `susun_katalog()`.

Panel di peta (`prakiraan.js`) dan halaman Data membaca berkas ini lewat
`lnAmbilTitik()` dan `lnRingkasTempat()` di `situs.js`. Kategori hujan per jam
dan per hari mengikuti BMKG, dan zona WIB/WITA/WIT dihampiri dari bujur.

Jangkauan prakiraan sekarang PER JAM dari 0 sampai 48 jam, lalu tiap 3 jam
sampai 120 jam, 73 langkah (`FORECAST_STEPS`). Karena jaraknya tidak seragam,
tiap langkah di `lnRingkasDeret()` membawa `dt` (jam yang diwakilinya), dan
jumlah hujan harian dihitung `r * dt`. Jangan menganggap jaraknya 3 jam.

NOMADS membatasi sekitar 120 permintaan per menit. `unduh.py` menjaga jeda
`JEDA_PERMINTAAN` dan mengulang 429 atau 5xx. Satu run penuh di Actions
sekitar 30 sampai 45 menit. Velocity JSON angin ditipiskan ke 0,5 derajat
(`lompat=2`) supaya keluarannya tetap jauh di bawah batas 1 GB Pages.

Selain 514 kota, `titik.json` memuat 226 bandara dari
`frontend/data/bandara.json` (OurAirports, domain publik: semua bandara besar
dan sedang, plus bandara kecil berjadwal atau berstatus "Airport"). Tempat
bandara punya elemen keempat, kode ICAO, `[nama, lat, lon, icao]`. Halaman
Data memisahkan keduanya dengan `r.icao` dan hanya menampilkan bandara
berkunci `"kelas": "utama"` (25 bandara). Lonceng peringatan di peta
melewati bandara, sebab kota di sekitarnya sudah mewakili.

## GPS, kisi_titik.bin

Supaya posisi GPS pembaca tidak dibulatkan ke kota terdekat, pipeline juga
menulis `kisi_titik.bin` dan `kisi_titik.json`: semua variabel `TITIK_VAR`
untuk kotak Indonesia `KOTAK_GPS`, int16 little endian, susunan
`[baris][kolom][variabel][waktu]`, nilai hilang -32768, dibagi `skala` di
berkas json. Baris 0 paling utara. `lnAmbilSel()` di `situs.js` mengambil
satu sel saja lewat HTTP Range, jadi server WAJIB mendukung Range (Pages
mendukung, `dev_server.py` sudah ditambah). Kalau gagal, panel jatuh ke kota
terdekat.

## Peringatan dini dan alarm

`lnPeringatanDini(r)` di `situs.js` menurunkan kejadian Waspada, Siaga, Awas
dari deret per jam (hujan, banjir harian, angin atau hembusan, petir, panas,
siklon, jarak pandang). Ambangnya tertulis di fungsi itu. Ini turunan model,
bukan peringatan resmi BMKG, dan teks di situs wajib tetap mengatakan itu.

Lonceng di peta (`prakiraan.js`) merangkum semua tempat, memberi penanda
berdenyut untuk Siaga dan Awas 24 jam ke depan, dan alarm opsional (Notification
API dan bunyi WebAudio) untuk lokasi pembaca. Tidak ada server push, jadi alarm
hanya berbunyi selama situs terbuka.

## Penerbangan

Tiga lapisan, `gust_surface` (GUST, knot), `visibility_surface` (VIS, km),
`ceiling_surface` (HGT pada `cloud_ceiling`, kaki). GFS mengisi "tidak ada
plafon" dengan sekitar 65617 kaki, jadi nilai di atas 30000 kaki dibaca
"tanpa plafon". Kategori VFR, MVFR, IFR, LIFR mengikuti FAA di
`lnKategoriTerbang()`.

Halaman `penerbangan.html` (`penerbangan.js`, global berawalan `lnb`/`LNB_`,
gaya `.pb-*` dan `.pbm-*` di `situs.css`) adalah terapan aspek penerbangan:
peta stasiun 226 bandara (daftar dengan pencarian dan saringan kategori di
kiri, penanda berwarna, lencana potensi badai, lapisan cuaca dari gambar
katalog, legenda),  ringkasan gaya METAR dan TAF yang DISUSUN dari model, angin silang per
ujung landasan, tabel 48 jam, dan briefing cuaca rute (sampel tiap sekitar 50
km di lintasan lingkaran besar). Nomor landasan ada di kunci `landas` pada
`frontend/data/bandara.json`; pipeline hanya membaca icao, nama, lat, lon,
jadi kunci itu aman (kunci lain: `iata`, `elev`, `kelas`). Bandara yang belum
ada di `titik.json` karena workflow belum jalan diambil dari `kisi_titik.bin`
oleh `lnbLengkapi()`. Teks halaman ini WAJIB tetap menyebut bahwa ini bukan
METAR, TAF, atau SIGMET resmi dan merujuk BMKG serta AIP.

## Kualitas udara dan kebakaran

GFS tidak membawa polutan. `udara.py` mengambil prakiraan CAMS dari
Open-Meteo sebagai kisi titik 1 derajat di `KOTAK_UDARA`, lalu
`ke_kisi_gfs()` menghaluskannya bilinear ke kisi GFS 0,25 derajat, supaya
gambarnya memakai `bounds` katalog yang sama. Di luar kotak NaN, jadi tembus
pandang. Lapisannya di `LAYERS_UDARA` (config), ditandai `"sumber": "cams"`,
dan `main()` melewatinya di putaran GFS lalu mengolahnya sesudahnya lewat
`olah_udara()`. Hanya langkah GFS yang jamnya ada di data CAMS yang dibuat
bingkainya, jadi polutan berhenti sekitar 4 sampai 5 hari. VOC diwakili
formaldehida (HCHO), sebab CAMS global tidak memberi VOC total. Panel kota
menghitung ISPU (PermenLHK 14/2020) dengan `lnIspu()` di `situs.js`.

`fire_weather` adalah indeks cuaca kebakaran Fosberg (FFWI), `"sumber":
"turunan"`, dihitung dari array suhu, kelembapan, dan angin GFS yang disimpan
selagi diolah (`BAHAN_FFWI`, kunci sementara `_nilai`), lalu laut dikosongkan
memakai LAND GFS f000.

Titik panas NASA FIRMS (VIIRS SNPP, NOAA-20, NOAA-21, dan MODIS, 48 jam,
wilayah SouthEast_Asia) ditulis ke `titik_panas.json`, BUKAN ke catalog.json,
sebab itu titik pengamatan. Peta menggambarnya sebagai lapisan titik yang
dinyalakan dari menu, terpisah dari lapisan kisi.

Kegagalan Open-Meteo atau FIRMS hanya dilaporkan lalu dilewati, tidak boleh
menjatuhkan prakiraan cuaca. Batas gratis Open-Meteo 10.000 panggilan sehari,
dan satu run memakai 980 titik, jadi jangan merapatkan `KISI_UDARA_LANGKAH`
tanpa menghitung ulang.

## Menu parameter dan panel

Semua parameter dipilih dari menu berkelompok (`lnBangunMenu()` di
`prakiraan.js`), tombol kanan atas atau badge "Parameter" di kiri atas.
Menu hanya mengklik tombol `.layer-btn` asli di `peta.html`, jadi parameter
baru wajib punya tombol itu dan juga wajib dimasukkan ke salah satu grup
`LN_MENU`, kalau tidak dia tidak bisa dipilih. Panel kiri bisa diperkecil
jadi satu baris, pilihannya diingat di localStorage `ln-panel-lipat`.

## Legenda

Bilah legenda lama (mm 1 sampai 60 dan lainnya) disembunyikan lewat CSS di
`situs.css` atas permintaan pemilik. Gantinya legenda mini kanan bawah,
`lnLegendaMini()` di `prakiraan.js`, yang membaca `LEGENDS` di `app.js`
langsung. Jadi `LEGENDS` tetap wajib sama dengan palet `render.py` (aturan 4),
dan parameter baru otomatis punya legenda asal entrinya ada di `LEGENDS`.

## Logo, tema, dan header

Logo pemilik, `frontend/img/logo-nusantara.png` (Nusantara Weather Forecast,
latar tembus pandang), dipasang sebagai `img.ln-logo` di header semua halaman,
di kartu merek peta (tanpa latar; malam memakai `logo-nusantara-terang.png`),
dan di gerbang login, langsung tanpa plakat. Favicon dan
ikon 192/512 adalah kepala elangnya. Di halaman bertema putih logo ITERA
memakai `logo-itera-gelap.png` (huruf putihnya diganti gelap).

Beranda, Data, Akun, Privasi, dan gerbang login bertema PUTIH. Variabel warna
didefinisikan ulang di `body.ln-halaman` (blok "TEMA PUTIH" di `situs.css`),
jadi menu di peta tetap gelap. Peta sendiri tetap memakai alas siang/malam.

Header halaman tetap menempel di atas (sticky). Pil sorotan menu meluncur ke
samping: antarhalaman dari item sebelumnya (sessionStorage `ln-sorot-dari`),
dan di Beranda mengikuti bagian yang sedang dibaca lewat atribut
`data-sorot="beranda|peta|data|tentang"` (`lnPasangSorot()` di `situs.js`).

## Hari ini

`lnRingkasDeret()` membuang hari yang sudah lewat di jam setempat, sebab deret
selalu mulai dari jam run GFS (kemarin atau dini hari). Tanpa itu "Hari ini"
masih tanggal kemarin sampai run berikutnya terbit.

## Login Google

Halaman Akun memakai Google Identity Services. Satu satunya isian adalah
`SITUS.googleClientId` di `frontend/situs.js`, OAuth Client ID tipe Web
application. Client ID itu pengenal publik, bukan rahasia, jadi boleh ada di
repo. Client secret TIDAK dipakai dan tidak boleh ditaruh di repo.

Tanpa server, JWT dari Google hanya dibuka untuk tampilan (nama, email, foto)
lalu disimpan di localStorage `ln-akun`, dibaca `lnAkun()`. Jangan memakainya
sebagai bukti identitas untuk apa pun. Asal yang diizinkan di Google Cloud
harus memuat alamat Pages dan alamat dev_server yang dipakai
(`https://romijulian.github.io`, `https://cuacanusantara.my.id`,
`https://www.cuacanusantara.my.id`, `http://127.0.0.1:8090`).

Domain sendiri `cuacanusantara.my.id` (Rumahweb) ditulis di `SITUS.domain`.
Karena Pages diterbitkan lewat Actions, domainnya diatur di Settings > Pages >
Custom domain, bukan lewat berkas CNAME.

`SITUS.wajibMasuk` menyalakan gerbang login di semua halaman kecuali Beranda,
Akun, dan Privasi (`LN_HALAMAN_BEBAS`, dan `_lnAlamatBebas()` yang mengenali
alamatnya sebelum `<body>` ada). Beranda sengaja terbuka supaya Google bisa
membaca isinya (dengan gerbang, crawler hanya melihat kartu login dan
peringkatnya jatuh); pengunjung yang belum masuk melihat ajakan
`lnAjakMasukBeranda()` dengan tombol Google di bawah tombol hero. Peta, Data,
dan Penerbangan tetap di balik gerbang. Halaman privasi WAJIB tetap terbuka,
Google memeriksanya. Gerbang ini cuma menyembunyikan tampilan, berkas data tetap
bisa diunduh langsung, jadi jangan menaruh apa pun yang rahasia di situs.

## Nama situs

Judul situs ditulis di satu tempat, `SITUS` di `frontend/situs.js`. Semua
elemen `[data-situs="nama"]` diisi dari situ. `situs.js` dimuat SEBELUM
`app.js` di halaman peta dan berbagi ruang nama global dengannya, jadi nama
global baru di `situs.js` wajib berawalan `LN_` atau `ln` supaya tidak bentrok.
`DATA_BASE` dan `ambilKatalog` sudah dipakai `app.js`.

## Bahasa peta, ID dan EN

Tombol ID/EN di peta dipasang `frontend/bahasa.js`. Kode peta tetap menulis
bahasa Indonesia; berkas itu menerjemahkan TEKS YANG TAMPIL (simpul teks dan
atribut title, placeholder, aria-label, data-tip) lewat kamus `LN_KAMUS` dan
pola kalimat `LN_POLA`, dengan MutationObserver untuk teks yang ditulis
belakangan. Pilihannya di localStorage `ln-bahasa`. Kalimat yang dirakit kode
(misalnya `lnKalimatHari()`, judul peringatan, popup titik panas) punya
polanya sendiri, jadi kalau kalimat sumbernya diubah, polanya wajib ikut
diubah, kalau tidak kalimat itu diam diam tetap berbahasa Indonesia. Teks baru
cukup ditambahkan ke `LN_KAMUS`. Nama kota dan kabupaten tidak diterjemahkan.

Latar panel peta (panel lokasi, tombol Parameter, lonceng, menu) hitam
transparan lewat variabel `--ln-kaca` di blok "KACA HITAM" `situs.css`. Badge
"Parameter : ..." di kiri atas disembunyikan.

## Latar siang dan malam

Peta memilih alasnya dari jam perangkat pembaca. Pukul 06:00 sampai 17:59 alas
Esri Light Gray dan semua lapisan bertema "light", selebihnya Dark Gray dan
"dark". Logikanya di `lnSiang()` dekat `LAYER_THEME` di `app.js`, dan bisa
dipaksa lewat alamat, `peta.html?tema=siang` atau `?tema=malam`. Lapisan baru
otomatis ikut, sebab `LAYER_THEME` diisi dari satu nilai `_temaWaktu`.

## Yang jangan dikerjakan

Jangan meng-commit isi `frontend/data/output/`. Data dimasak ulang oleh GitHub
Actions lalu diterbitkan langsung ke Pages, dan `.gitignore` sudah menutupnya.

Jangan menambah pustaka baru untuk pekerjaan yang sudah bisa dilakukan numpy,
Pillow, xarray, atau requests.

Jangan menulis ulang `app.js` dari nol. Berkas itu panjang, tapi yang biasanya
perlu disentuh cuma bagian legenda dan daftar parameter.
