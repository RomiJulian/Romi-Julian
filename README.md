# Template Praktikum Meteorologi Terapan

Situs cuaca interaktif. Petanya sudah jadi, **datanya belum ada**. Mengisi
datanya, menerbitkannya, dan membuatnya memperbarui diri sendiri itu yang
dikerjakan di praktikum.

## Keadaan awal

Membuka halamannya sekarang memperlihatkan peta yang hidup, panel parameter
dan panel model yang bisa dibuka, lalu satu kotak di tengah yang berbunyi
"Belum ada data". Itu memang titik berangkatnya, bukan kerusakan.

Folder keluaran sengaja kosong. Hasil pipeline tidak pernah ikut repo, sebab
datanya dimasak ulang tiap beberapa jam dan menyimpannya di riwayat Git cuma
membuat repo membengkak tanpa guna.

## Isi repo

```
backend/pipeline/config.py   semua yang bisa disetel, domain, langkah, parameter
backend/pipeline/unduh.py    mengambil GRIB dari NOMADS
backend/pipeline/render.py   GRIB jadi gambar, palet ada di sini
backend/pipeline/run.py      penjalan, menulis catalog.json
frontend/                    beranda, peta, halaman data, dan akun
dev_server.py                server lokal untuk melihat hasilnya
.github/workflows/           penjadwal dan penerbit
CLAUDE.md                    kontrak data, dibaca Claude Code sendiri
```

## Menjalankan

Semua perintah dijalankan dari akar repo. Tidak ada path yang perlu disunting
di mana pun.

```
python3 -m venv ~/venv-praktikum
source ~/venv-praktikum/bin/activate
python3 -m pip install -r backend/requirements.txt

python3 -m backend.pipeline.run
python3 dev_server.py
```

Lalu buka <http://127.0.0.1:8090> untuk beranda, petanya di `/peta.html`. Mesin yang dipakai bersama memakai port
sendiri sendiri, `python3 dev_server.py 8123`.

## Sembilan parameter

Angin permukaan, hujan per jam, akumulasi hujan 24 jam, suhu 2 meter,
kelembapan, tutupan awan, tekanan muka laut, CAPE, dan CIN. Semuanya dari
model GFS milik NOAA/NCEP, kisi 0,25 derajat, lewat penyaring NOMADS.

Tombol parameter yang datanya belum ada akan terlihat redup. Begitu pipeline
dijalankan, semuanya menyala.

## Menerbitkan

Alur kerja di `.github/workflows/` memasak ulang data empat kali sehari lalu
menerbitkannya ke GitHub Pages tanpa menyentuh riwayat repo.

Sebelum itu berguna, Pages harus disetel sekali. Buka **Settings**, **Pages**,
lalu pada **Source** pilih **GitHub Actions**. Kalau masih "Deploy from a
branch", langkah penerbitannya gagal.

## Catatan

Tidak ada kunci API dan tidak ada sandi di repo ini. Data GFS terbuka untuk
umum, jadi alur kerjanya berjalan tanpa satu pun rahasia yang perlu disimpan.
