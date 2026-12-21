/*
 * Kerangka bersama semua halaman: nama situs, menu kanan atas, dan alat bantu
 * membaca catalog.json.
 *
 * Nama dan identitas situs CUMA ditulis di SITUS di bawah. Halaman mana pun
 * yang punya elemen [data-situs="nama"] atau [data-situs="sub"] diisi dari
 * sini, jadi mengganti judul cukup di satu tempat.
 *
 * Berkas ini tidak menyentuh app.js. Peta tetap membaca catalog.json sendiri.
 */
const SITUS = {
  nama: "Langit Nusantara",
  sub: "Prakiraan cuaca GFS untuk Indonesia",
  matkul: "Meteorologi Terapan",
  institusi: "Institut Teknologi Sumatera",
  // Domain sendiri. Diatur di GitHub Settings > Pages > Custom domain, dan
  // DNS-nya di penyedia domain (Rumahweb). Kosongkan untuk kembali ke github.io.
  domain: "cuacanusantara.my.id",
  // Profil pemilik, tampil di halaman Akun. Baris yang kosong tidak ditampilkan.
  pemilik: {
    nama: "Romi Julian",
    nim: "",
    prodi: "",
    github: "RomiJulian",
    repo: "Romi-Julian",
  },
  /* Login Google (Google Identity Services). Isi dengan OAuth Client ID tipe
     "Web application" dari Google Cloud Console, bentuknya
     "1234-abcd.apps.googleusercontent.com". Client ID BUKAN rahasia, memang
     dirancang tampil di halaman web, jadi aman ditulis di sini. Yang rahasia
     itu "client secret", dan itu TIDAK dipakai dan JANGAN ditaruh di repo.
     Kosong berarti tombol login diganti petunjuk cara mengisinya. */
  googleClientId: "129829872660-ol4q78iar12mm3c64ajqfrf4mri438o2.apps.googleusercontent.com",
  // Wajib masuk sebelum melihat isi situs. Halaman Akun dan Privasi selalu
  // terbuka, Google mewajibkan kebijakan privasi bisa dibaca tanpa login.
  wajibMasuk: true,
};

const LN_KATALOG = "data/output/gfs/catalog.json";
const LN_DATA = "data/output/gfs/";

/* Keterangan tiap parameter. Kuncinya sama persis dengan LAYERS di
   backend/pipeline/config.py dan data-layer di peta.html. Ikonnya sama dengan
   tombol parameter di peta supaya dua halaman terasa satu. */
const PARAMETER = {
  wind_surface: {
    nama: "Angin 10 m", ikon: "air", satuan: "knot",
    ringkas: "Arah dan kecepatan angin 10 meter di atas permukaan.",
    rinci: "Komponen timur-barat (UGRD) dan utara-selatan (VGRD) digabung menjadi kecepatan. Di peta tampil sebagai partikel bergerak.",
    statistik: "Kecepatan maksimum",
  },
  rain_surface: {
    nama: "Hujan", ikon: "rainy", satuan: "mm/jam",
    ringkas: "Laju hujan sesaat di permukaan.",
    rinci: "PRATE dalam kg m⁻² s⁻¹ dikali 3600 sehingga menjadi milimeter per jam.",
    statistik: "Laju maksimum",
  },
  rain_accum_surface: {
    nama: "Akumulasi Hujan 24 Jam", ikon: "water_drop", satuan: "mm/hari",
    ringkas: "Total hujan dalam satu hari penuh (UTC).",
    rinci: "Laju hujan tiap 3 jam dijumlahkan untuk satu tanggal UTC yang lengkap delapan langkah. Panel kota memakai deret per jam sehingga totalnya bisa sedikit berbeda.",
    statistik: "Total maksimum",
  },
  temp_surface: {
    nama: "Suhu 2 m", ikon: "thermostat", satuan: "°C",
    ringkas: "Suhu udara 2 meter di atas permukaan.",
    rinci: "TMP dalam Kelvin dikurangi 273,15 menjadi derajat Celsius.",
    statistik: "Suhu maksimum",
  },
  humidity_surface: {
    nama: "Kelembapan", ikon: "humidity_percentage", satuan: "%",
    ringkas: "Kelembapan relatif udara 2 meter.",
    rinci: "RH, perbandingan uap air terhadap kapasitas jenuhnya pada suhu yang sama.",
    statistik: "Kelembapan maksimum",
  },
  cloud_surface: {
    nama: "Tutupan Awan", ikon: "cloud", satuan: "%",
    ringkas: "Persentase langit yang tertutup awan.",
    rinci: "TCDC, tutupan awan total seluruh lapisan atmosfer.",
    statistik: "Tutupan maksimum",
  },
  pressure_surface: {
    nama: "Tekanan Muka Laut", ikon: "speed", satuan: "hPa",
    ringkas: "Tekanan udara yang direduksi ke muka laut.",
    rinci: "PRMSL. Nilai sangat tinggi di dataran tinggi Asia adalah efek reduksi ke muka laut, bukan galat.",
    statistik: "Tekanan maksimum",
  },
  storm_potential: {
    nama: "CAPE", ikon: "thunderstorm", satuan: "J/kg",
    ringkas: "Energi labil, bahan bakar awan badai.",
    rinci: "Convective Available Potential Energy. Di atas sekitar 1000 J/kg atmosfer cukup labil untuk badai guntur.",
    statistik: "CAPE maksimum",
  },
  cin_surface: {
    nama: "CIN", ikon: "shield", satuan: "J/kg",
    ringkas: "Lapisan penahan yang menghambat udara naik.",
    rinci: "Convective Inhibition, bernilai negatif. Makin negatif makin kuat penahannya. Nilai maksimum mendekati nol, jadi angka di sini kurang bermakna.",
    statistik: "Nilai maksimum",
  },
  gust_surface: {
    nama: "Hembusan Angin", ikon: "wind_power", satuan: "knot",
    ringkas: "Hembusan angin terkuat sesaat di permukaan, penting untuk lepas landas dan mendarat.",
    rinci: "GUST dalam m/s dikali 1,94 menjadi knot. Hembusan di atas 25 knot menyulitkan pesawat kecil, di atas 35 knot pesawat penumpang.",
    statistik: "Hembusan maksimum",
  },
  visibility_surface: {
    nama: "Jarak Pandang", ikon: "visibility", satuan: "km",
    ringkas: "Seberapa jauh benda masih terlihat di permukaan. Turun karena hujan, kabut, atau asap.",
    rinci: "VIS dalam meter dibagi 1000. Di bawah 8 km kategori MVFR, di bawah 4,8 km IFR, di bawah 1,6 km LIFR.",
    statistik: "Jarak pandang terjauh",
  },
  ceiling_surface: {
    nama: "Ketinggian Dasar Awan", ikon: "flight", satuan: "ft",
    ringkas: "Tinggi dasar awan terendah yang menutup langit, batas terbang visual.",
    rinci: "HGT pada level cloud ceiling, meter dikali 3,28 menjadi kaki. Di bawah 3000 kaki MVFR, di bawah 1000 kaki IFR, di bawah 500 kaki LIFR. Nilai sangat tinggi berarti langit tidak tertutup.",
    statistik: "Dasar awan tertinggi",
  },
  pm25_surface: {
    nama: "PM2.5", ikon: "blur_on", satuan: "\u00b5g/m\u00b3",
    ringkas: "Partikel halus di bawah 2,5 mikron, masuk sampai paru paru. Polutan utama asap kebakaran.",
    rinci: "Prakiraan komposisi atmosfer CAMS (Copernicus/ECMWF) lewat Open-Meteo, kisi 1 derajat dihaluskan ke peta. Kategori ISPU: Baik sampai 15,5, Sedang sampai 55,4, Tidak sehat sampai 150,4, Sangat tidak sehat sampai 250,4, di atasnya Berbahaya.",
    statistik: "Konsentrasi tertinggi",
  },
  pm10_surface: {
    nama: "PM10", ikon: "grain", satuan: "\u00b5g/m\u00b3",
    ringkas: "Partikel kasar di bawah 10 mikron: debu, asap, abu.",
    rinci: "CAMS lewat Open-Meteo. Kategori ISPU: Baik sampai 50, Sedang sampai 150, Tidak sehat sampai 350, Sangat tidak sehat sampai 420, di atasnya Berbahaya.",
    statistik: "Konsentrasi tertinggi",
  },
  so2_surface: {
    nama: "SO\u2082", ikon: "factory", satuan: "\u00b5g/m\u00b3",
    ringkas: "Sulfur dioksida dari PLTU batu bara, smelter, kapal, dan gunung api.",
    rinci: "CAMS lewat Open-Meteo. Batas ISPU 52 Baik, 180 Sedang, 400 Tidak sehat, 800 Sangat tidak sehat. Lonjakan setempat sering datang dari letusan gunung api.",
    statistik: "Konsentrasi tertinggi",
  },
  co_surface: {
    nama: "CO", ikon: "local_fire_department", satuan: "\u00b5g/m\u00b3",
    ringkas: "Karbon monoksida dari pembakaran tidak sempurna, kendaraan dan kebakaran lahan.",
    rinci: "CAMS lewat Open-Meteo. Batas ISPU 4000 Baik, 8000 Sedang, 15000 Tidak sehat. Nilai yang naik jauh di atas latar biasanya tanda asap kebakaran.",
    statistik: "Konsentrasi tertinggi",
  },
  no2_surface: {
    nama: "NO\u2082", ikon: "directions_car", satuan: "\u00b5g/m\u00b3",
    ringkas: "Nitrogen dioksida dari kendaraan bermotor dan industri, tinggi di kota besar.",
    rinci: "CAMS lewat Open-Meteo. Batas ISPU 80 Baik, 200 Sedang, 1130 Tidak sehat.",
    statistik: "Konsentrasi tertinggi",
  },
  o3_surface: {
    nama: "O\u2083", ikon: "wb_sunny", satuan: "\u00b5g/m\u00b3",
    ringkas: "Ozon permukaan, terbentuk dari polutan lain di bawah sinar matahari, puncak siang hari.",
    rinci: "CAMS lewat Open-Meteo. Batas ISPU 120 Baik, 235 Sedang, 400 Tidak sehat, 800 Sangat tidak sehat.",
    statistik: "Konsentrasi tertinggi",
  },
  co2_surface: {
    nama: "CO\u2082", ikon: "co2", satuan: "ppm",
    ringkas: "Karbon dioksida, gas rumah kaca utama. Latar global sekitar 425 ppm.",
    rinci: "CAMS lewat Open-Meteo. CO2 di udara luar tidak berbahaya bagi kesehatan pada kadar ini, jadi skalanya dibaca relatif terhadap latar global: makin merah makin tinggi emisi di sekitarnya.",
    statistik: "Kadar tertinggi",
  },
  hcho_surface: {
    nama: "VOC (HCHO)", ikon: "science", satuan: "\u00b5g/m\u00b3",
    ringkas: "Formaldehida, penanda senyawa organik mudah menguap (VOC) dari vegetasi, asap, dan industri.",
    rinci: "CAMS global tidak memberi VOC total. Formaldehida (HCHO) dipakai sebagai penanda, sebab ia hasil oksidasi hampir semua VOC dan juga keluar langsung dari asap kebakaran.",
    statistik: "Konsentrasi tertinggi",
  },
  fire_weather: {
    nama: "Cuaca Kebakaran", ikon: "local_fire_department", satuan: "FFWI",
    ringkas: "Indeks cuaca kebakaran Fosberg: seberapa mendukung cuaca untuk api menyala dan menjalar.",
    rinci: "Fosberg Fire Weather Index 0 sampai 100, dihitung dari suhu, kelembapan, dan angin GFS, hanya di daratan. Di bawah 15 rendah, 15 sampai 30 sedang, 30 sampai 50 tinggi, 50 sampai 70 sangat tinggi, di atas 70 ekstrem. Ini potensi dari cuaca, bukan api yang sedang terjadi. Api yang terdeteksi satelit ada di lapisan Titik Panas.",
    statistik: "Indeks tertinggi",
  },
};

/* Deret kualitas udara di titik.json, urutan tampil di panel. */
const LN_UDARA = ["pm25", "pm10", "so2", "co", "no2", "o3", "co2", "hcho"];
const LN_UDARA_NAMA = { pm25: "PM2.5", pm10: "PM10", so2: "SO\u2082", co: "CO", no2: "NO\u2082", o3: "O\u2083", co2: "CO\u2082", hcho: "VOC (HCHO)" };
/* Kategori indeks cuaca kebakaran Fosberg. */
function lnKategoriFfwi(x) {
  if (x == null) return null;
  if (x < 15) return { kata: "Rendah", warna: "#16a34a", tingkat: 0 };
  if (x < 30) return { kata: "Sedang", warna: "#facc15", tingkat: 1 };
  if (x < 50) return { kata: "Tinggi", warna: "#f97316", tingkat: 2 };
  if (x < 70) return { kata: "Sangat tinggi", warna: "#dc2626", tingkat: 3 };
  return { kata: "Ekstrem", warna: "#7e22ce", tingkat: 4 };
}

/* Kategori ISPU (PermenLHK 14/2020) dari konsentrasi. Batas per polutan
   dalam \u00b5g/m\u00b3, indeksnya 50, 100, 200, 300. Dipakai panel kota. */
const LN_ISPU_BATAS = {
  pm25: [15.5, 55.4, 150.4, 250.4, 500],
  pm10: [50, 150, 350, 420, 500],
  so2: [52, 180, 400, 800, 1200],
  co: [4000, 8000, 15000, 30000, 45000],
  no2: [80, 200, 1130, 2260, 3000],
  o3: [120, 235, 400, 800, 1000],
};
const LN_ISPU_KATA = [
  { kata: "Baik", warna: "#22c55e", saran: "Udara bersih, aman untuk kegiatan di luar." },
  { kata: "Sedang", warna: "#3b82f6", saran: "Masih dapat diterima. Orang yang sangat sensitif sebaiknya mengurangi kegiatan berat di luar." },
  { kata: "Tidak sehat", warna: "#facc15", saran: "Kelompok sensitif (anak, lansia, penderita asma dan jantung) kurangi kegiatan di luar dan pakai masker." },
  { kata: "Sangat tidak sehat", warna: "#dc2626", saran: "Semua orang kurangi kegiatan di luar, pakai masker N95, tutup jendela." },
  { kata: "Berbahaya", warna: "#3b0764", saran: "Hindari keluar rumah. Ikuti arahan pemerintah daerah." },
];
function lnIspu(nama, c) {
  const b = LN_ISPU_BATAS[nama];
  if (!b || c == null) return null;
  const ib = [0, 50, 100, 200, 300, 500];
  let k = 0;
  while (k < b.length - 1 && c > b[k]) k++;
  const bawah = k ? b[k - 1] : 0;
  const indeks = Math.round(ib[k] + ((ib[k + 1] - ib[k]) * (Math.min(c, b[k]) - bawah)) / (b[k] - bawah));
  return { indeks, tingkat: Math.min(4, k), ...LN_ISPU_KATA[Math.min(4, k)] };
}

const MENU = [
  { href: "index.html", label: "Beranda", ikon: "home", kunci: "beranda" },
  { href: "peta.html", label: "Peta", ikon: "map", kunci: "peta" },
  { href: "data.html", label: "Data", ikon: "dataset", kunci: "data" },
  { href: "penerbangan.html", label: "Penerbangan", ikon: "flight", kunci: "penerbangan" },
  { href: "index.html#tentang", label: "Tentang", ikon: "info", kunci: "tentang" },
];

/* Parameter favorit dari halaman Akun. Tombol Peta di menu langsung membuka
   parameter itu lewat hash #l=, yang memang dibaca app.js. */
function favorit() {
  try { return localStorage.getItem("ln-favorit") || ""; } catch { return ""; }
}

/* Akun Google yang sedang masuk, disimpan di localStorage browser ini saja.
   Situs statis tidak punya server, jadi tidak ada yang dikirim ke mana pun. */
const LN_AKUN = "ln-akun";
function lnAkun() {
  try { return JSON.parse(localStorage.getItem(LN_AKUN) || "null"); } catch { return null; }
}
function lnSimpanAkun(a) {
  try { a ? localStorage.setItem(LN_AKUN, JSON.stringify(a)) : localStorage.removeItem(LN_AKUN); } catch {}
}
const lnInisial = (nama) => String(nama || "?").split(/\s+/).map((k) => k[0]).slice(0, 2).join("").toUpperCase();
const lnAman = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function pasangMenu() {
  const halaman = document.body.dataset.halaman || "";
  const fav = favorit();
  document.querySelectorAll("[data-nav]").forEach((nav) => {
    const tautan = MENU.map((m) => {
      let href = m.href;
      if (m.kunci === "peta" && fav && PARAMETER[fav]) href += "#l=" + fav;
      const aktif = m.kunci === halaman ? ' aria-current="page"' : "";
      return `<a class="nav-item" data-kunci="${m.kunci}" href="${href}"${aktif} title="${m.label}">
        <span class="material-symbols-outlined">${m.ikon}</span><span class="nav-lbl">${m.label}</span></a>`;
    }).join("");
    const akunAktif = halaman === "akun" ? ' aria-current="page"' : "";
    // Sudah masuk Google: foto dan nama depannya. Belum: ikon orang dan "Masuk".
    const akun = lnAkun();
    const avatar = !akun ? '<span class="material-symbols-outlined">person</span>'
      : akun.foto ? `<img src="${lnAman(akun.foto)}" alt="" referrerpolicy="no-referrer" />`
      : lnInisial(akun.nama);
    const label = akun ? lnAman(String(akun.nama || "Akun").split(/\s+/)[0]) : "Masuk";
    nav.innerHTML = `${tautan}<a class="nav-akun${akun ? " masuk" : ""}" href="akun.html"${akunAktif} title="${akun ? "Masuk sebagai " + lnAman(akun.nama) : "Masuk dengan Google"}">
      <span class="nav-avatar">${avatar}</span><span class="nav-lbl">${label}</span></a>`;
  });
  document.querySelectorAll('[data-situs="nama"]').forEach((el) => { el.textContent = SITUS.nama; });
  document.querySelectorAll('[data-situs="sub"]').forEach((el) => { el.textContent = SITUS.sub; });
}

async function lnAmbilKatalog() {
  const res = await fetch(LN_KATALOG, { cache: "no-store" });
  if (!res.ok) throw new Error("catalog.json HTTP " + res.status);
  return res.json();
}

/* Katalog selalu UTC berakhiran Z (aturan 5 di CLAUDE.md). Di sini diubah ke
   WIB untuk dibaca orang. */
const _fmt = (opsi) => new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", ...opsi });
function wib(iso, gaya = "lengkap") {
  if (!iso) return "—";
  const d = new Date(iso);
  if (gaya === "jam") return _fmt({ hour: "2-digit", minute: "2-digit" }).format(d).replace(".", ":") + " WIB";
  if (gaya === "tanggal") return _fmt({ weekday: "short", day: "numeric", month: "short" }).format(d);
  return _fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })
    .format(d).replace(/(\d{2})\.(\d{2})$/, "$1:$2") + " WIB";
}

function sejak(iso) {
  const menit = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (menit < 1) return "baru saja";
  if (menit < 60) return menit + " menit lalu";
  const jam = Math.round(menit / 60);
  if (jam < 48) return jam + " jam lalu";
  return Math.round(jam / 24) + " hari lalu";
}

/* Nilai puncak satu bingkai. Lapisan angin menyimpannya di speed_knots_max. */
function nilaiBingkai(f) {
  if (f.speed_knots_max != null) return f.speed_knots_max;
  return f.value_max != null ? f.value_max : null;
}

function angka(v, desimal = 1) {
  if (v == null || Number.isNaN(v)) return "—";
  return v.toLocaleString("id-ID", { maximumFractionDigits: desimal, minimumFractionDigits: 0 });
}

/* Bingkai yang paling dekat dengan jam sekarang, supaya ringkasan di beranda
   menunjukkan keadaan saat ini, bukan jam inisiasi model. */
function bingkaiSekarang(frames) {
  const kini = Date.now();
  let terbaik = frames[0];
  for (const f of frames) {
    if (Math.abs(new Date(f.valid_time) - kini) < Math.abs(new Date(terbaik.valid_time) - kini)) terbaik = f;
  }
  return terbaik;
}


/* ===================== PRAKIRAAN KOTA =====================
   Dipakai panel prakiraan di peta dan halaman Data. Sumbernya titik.json,
   deret per 3 jam untuk 514 kota dan kabupaten yang disampel pipeline dari
   kisi GFS yang sama dengan gambar peta. Semua nama global berawalan ln
   supaya tidak bentrok dengan app.js. */
const LN_TITIK = LN_DATA + "titik.json";
let _lnTitikJanji = null;
function lnAmbilTitik() {
  if (!_lnTitikJanji) _lnTitikJanji = fetch(LN_TITIK, { cache: "no-store" })
    .then((r) => { if (!r.ok) throw new Error("titik.json HTTP " + r.status); return r.json(); })
    .catch((e) => { _lnTitikJanji = null; throw e; });
  return _lnTitikJanji;
}

/* Zona waktu Indonesia dihampiri dari bujur. Batasnya dipilih supaya ibu kota
   provinsi jatuh di zona yang benar: Banjarmasin 114,6 sudah WITA, Palangka
   Raya 113,9 masih WIB, Manado 124,8 WITA, Ternate 127,4 WIT. */
function lnZona(lon) {
  if (lon < 114.5) return { nama: "WIB", jam: 7 };
  if (lon < 126) return { nama: "WITA", jam: 8 };
  return { nama: "WIT", jam: 9 };
}
/* Tanggal lokal sebagai objek Date "palsu" di UTC, supaya getUTC* memberi jam
   setempat tanpa bergantung pada zona waktu perangkat pembaca. */
const lnLokal = (iso, zona) => new Date(new Date(iso).getTime() + zona.jam * 3600000);
const LN_HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const LN_HARI_PANJANG = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const LN_BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const lnJam = (d) => String(d.getUTCHours()).padStart(2, "0") + ".00";

/* Kategori hujan per jam, mengikuti pembagian BMKG. */
function lnHujanJam(mm) {
  if (mm == null) return { tingkat: 0, kata: "—" };
  if (mm < 0.1) return { tingkat: 0, kata: "Tidak hujan" };
  if (mm < 1) return { tingkat: 1, kata: "Gerimis" };
  if (mm < 5) return { tingkat: 2, kata: "Hujan ringan" };
  if (mm < 10) return { tingkat: 3, kata: "Hujan sedang" };
  if (mm < 20) return { tingkat: 4, kata: "Hujan lebat" };
  return { tingkat: 5, kata: "Hujan sangat lebat" };
}
/* Kategori hujan harian BMKG, mm per 24 jam. */
function lnHujanHari(mm) {
  if (mm < 0.5) return { tingkat: 0, kata: "Tidak hujan" };
  if (mm < 20) return { tingkat: 1, kata: "Hujan ringan" };
  if (mm < 50) return { tingkat: 2, kata: "Hujan sedang" };
  if (mm < 100) return { tingkat: 3, kata: "Hujan lebat" };
  if (mm < 150) return { tingkat: 4, kata: "Hujan sangat lebat" };
  return { tingkat: 5, kata: "Hujan ekstrem" };
}

/* Kondisi cuaca satu langkah, dari hujan, awan, dan CAPE. Ikonnya nama
   Material Symbols, kelasnya untuk warna. */
function lnKondisi(hujan, awan, cape, malam) {
  const h = lnHujanJam(hujan);
  // Petir butuh hujan berarti DAN udara labil. CAPE tropis memang sering di
  // atas 1000, jadi ambangnya 1500 dengan hujan sedang, supaya ikon petir
  // tidak muncul di hampir setiap kota setiap hari.
  if (h.tingkat >= 3 && cape != null && cape >= 1500)
    return { ikon: "thunderstorm", kelas: "k-petir", kata: "Hujan disertai petir" };
  if (h.tingkat >= 4) return { ikon: "rainy_heavy", kelas: "k-lebat", kata: h.kata };
  if (h.tingkat >= 2) return { ikon: "rainy", kelas: "k-hujan", kata: h.kata };
  if (h.tingkat === 1) return { ikon: "rainy_light", kelas: "k-gerimis", kata: "Gerimis" };
  if (awan == null) return { ikon: "help", kelas: "", kata: "—" };
  if (awan < 20) return { ikon: malam ? "clear_night" : "sunny", kelas: "k-cerah", kata: "Cerah" };
  if (awan < 50) return { ikon: malam ? "partly_cloudy_night" : "partly_cloudy_day", kelas: "k-cerah", kata: "Cerah berawan" };
  if (awan < 85) return { ikon: "cloud", kelas: "k-awan", kata: "Berawan" };
  return { ikon: "filter_drama", kelas: "k-awan", kata: "Mendung" };
}

/* Suhu yang terasa (indeks panas NOAA, rumus Rothfusz). Di bawah 27 °C atau
   udara kering, indeks panas tidak berarti dan suhu biasa dikembalikan. */
function lnTerasa(t, rh) {
  if (t == null || rh == null || t < 27 || rh < 40) return t;
  const f = t * 9 / 5 + 32;
  const hi = -42.379 + 2.04901523 * f + 10.14333127 * rh - 0.22475541 * f * rh
    - 6.83783e-3 * f * f - 5.481717e-2 * rh * rh + 1.22874e-3 * f * f * rh
    + 8.5282e-4 * f * rh * rh - 1.99e-6 * f * f * rh * rh;
  return (hi - 32) * 5 / 9;
}
function lnWaspadaPanas(hi) {
  // Ambang NOAA 32 °C hampir selalu terlampaui di Indonesia, jadi yang
  // ditandai baru mulai 41 °C, kategori Bahaya.
  if (hi == null || hi < 41) return null;
  if (hi < 54) return "Bahaya, kram dan kelelahan panas mungkin terjadi";
  return "Sangat berbahaya";
}

/* Angin, knot ke kata skala Beaufort. */
function lnAnginKata(kt) {
  if (kt == null) return "—";
  const b = [[1, "Tenang"], [4, "Sangat lemah"], [7, "Lemah"], [11, "Sepoi"], [17, "Sedang"],
             [22, "Segar"], [28, "Kencang"], [34, "Sangat kencang"]];
  for (const [batas, kata] of b) if (kt < batas) return kata;
  return "Badai";
}
const LN_ARAH = ["utara", "timur laut", "timur", "tenggara", "selatan", "barat daya", "barat", "barat laut"];
const lnArah = (deg) => deg == null ? "" : LN_ARAH[Math.round(deg / 45) % 8];

/* Ringkasan satu tempat: deret per langkah dan rangkuman per hari setempat. */
function lnRingkasTempat(titik, i) {
  const [nama, lat, lon, icao] = titik.places[i];
  const s = (v) => (titik.series[v] ? titik.series[v][i] : null);
  return lnRingkasDeret(nama, lat, lon, titik.times, s, icao || "");
}

/* Ringkasan dari deret apa saja, kota, bandara, atau sel kisi GPS.
   `ambil(nama)` mengembalikan array per waktu atau null.
   Langkahnya tidak rata, per jam lalu tiap 3 jam, jadi tiap langkah membawa
   `dt`, berapa jam yang diwakilinya. Laju hujan dikali dt untuk dijumlah. */
function lnRingkasDeret(nama, lat, lon, times, ambil, icao = "") {
  const zona = lnZona(lon);
  const kosong = times.map(() => null);
  const s = (v) => ambil(v) || kosong;
  const T = s("temp"), R = s("rain"), W = s("wind"), D = s("wdir"), H = s("rh"),
        C = s("cloud"), P = s("pres"), K = s("cape"), G = s("gust"), V = s("vis"), L = s("ceil");
  const jamKe = times.map((iso) => new Date(iso).getTime() / 3600000);
  const langkah = times.map((iso, k) => {
    const lok = lnLokal(iso, zona), jam = lok.getUTCHours();
    const malam = jam < 6 || jam >= 18;
    const dt = k < times.length - 1 ? jamKe[k + 1] - jamKe[k] : (k ? jamKe[k] - jamKe[k - 1] : 1);
    return { k, iso, lok, jam, malam, dt, t: T[k], r: R[k], w: W[k], d: D[k], h: H[k], c: C[k], p: P[k], cape: K[k],
             g: G[k], v: V[k], ceil: L[k], terasa: lnTerasa(T[k], H[k]), kondisi: lnKondisi(R[k], C[k], K[k], malam),
             terbang: lnKategoriTerbang(V[k], L[k]),
             udara: LN_UDARA.reduce((o, v) => { const a = ambil(v); o[v] = a ? a[k] : null; return o; }, {}),
             ffwi: (ambil("ffwi") || kosong)[k] };
  });
  const hari = [];
  for (const l of langkah) {
    const kunci = l.lok.toISOString().slice(0, 10);
    let h = hari[hari.length - 1];
    if (!h || h.kunci !== kunci) { h = { kunci, lok: l.lok, langkah: [] }; hari.push(h); }
    h.langkah.push(l);
  }
  /* Hari yang sudah lewat di jam setempat dibuang. Run GFS terbit sekitar
     lima jam sesudah jam run-nya, jadi deretnya selalu mulai dari hari
     kemarin atau dini hari tadi. Tanpa ini, lewat pukul 00:00 "Hari ini"
     masih menunjuk tanggal kemarin sampai run berikutnya terbit. */
  const kunciKini = lnLokal(new Date().toISOString(), zona).toISOString().slice(0, 10);
  while (hari.length > 1 && hari[0].kunci < kunciKini) hari.shift();
  for (const h of hari) {
    const ada = (a) => a.filter((x) => x != null);
    const t = ada(h.langkah.map((l) => l.t));
    h.min = t.length ? Math.min(...t) : null;
    h.max = t.length ? Math.max(...t) : null;
    h.hujan = h.langkah.reduce((a, l) => a + (l.r != null ? l.r * l.dt : 0), 0);
    h.hujanPuncak = Math.max(0, ...ada(h.langkah.map((l) => l.r)));
    h.anginMaks = Math.max(0, ...ada(h.langkah.map((l) => l.w)));
    h.gustMaks = Math.max(0, ...ada(h.langkah.map((l) => l.g)));
    h.terasaMaks = Math.max(...ada(h.langkah.map((l) => l.terasa)), -99);
    h.capeMaks = Math.max(0, ...ada(h.langkah.map((l) => l.cape)));
    const siang = h.langkah.filter((l) => !l.malam);
    const awan = ada((siang.length ? siang : h.langkah).map((l) => l.c));
    h.awan = awan.length ? awan.reduce((a, b) => a + b, 0) / awan.length : null;
    h.kategori = lnHujanHari(h.hujan);
    h.kondisi = lnKondisi(h.hujanPuncak, h.awan, h.capeMaks, false);
    h.lengkap = h.langkah.reduce((a, l) => a + l.dt, 0) >= 21;
  }
  return { nama, lat, lon, icao, zona, langkah, hari };
}

/* Langkah yang paling dekat dengan jam sekarang. */
function lnIndeksKini(r) {
  const kini = Date.now();
  let terbaik = 0;
  r.langkah.forEach((l, k) => {
    if (Math.abs(new Date(l.iso) - kini) < Math.abs(new Date(r.langkah[terbaik].iso) - kini)) terbaik = k;
  });
  return terbaik;
}

/* Kategori penerbangan FAA dari jarak pandang (km) dan plafon (kaki).
   Plafon di atas 30.000 kaki dari GFS berarti langit tidak tertutup. */
function lnKategoriTerbang(vis, ceil) {
  if (vis == null && ceil == null) return null;
  const c = ceil == null || ceil >= 30000 ? Infinity : ceil;
  const v = vis == null ? Infinity : vis;
  if (c < 500 || v < 1.6) return { kode: "LIFR", kelas: "t-lifr", kata: "Sangat buruk, hanya instrumen dengan batas rendah" };
  if (c < 1000 || v < 4.8) return { kode: "IFR", kelas: "t-ifr", kata: "Buruk, wajib terbang instrumen" };
  if (c <= 3000 || v <= 8) return { kode: "MVFR", kelas: "t-mvfr", kata: "Marginal, terbang visual dengan hati hati" };
  return { kode: "VFR", kelas: "t-vfr", kata: "Baik untuk terbang visual" };
}
const lnPlafonKata = (ceil) => ceil == null || ceil >= 30000 ? "Tidak tertutup" : angka(Math.round(ceil / 100) * 100, 0) + " ft";

/* ===================== PERINGATAN DINI =====================
   Memindai deret per jam satu tempat dan mengumpulkan kejadian berbahaya.
   Tingkatnya meniru pola BMKG: 1 Waspada, 2 Siaga, 3 Awas. Ambangnya ambang
   umum, BUKAN peringatan resmi. Kejadian beruntun dengan jenis sama digabung
   jadi satu, dengan jam mulai, jam selesai, dan nilai puncaknya. */
const LN_TINGKAT = ["", "Waspada", "Siaga", "Awas"];
const LN_SARAN = {
  hujan: "Hindari bantaran sungai, lereng curam, dan genangan. Bersihkan saluran air dan siapkan rencana mengungsi bila tinggal di daerah rawan banjir atau longsor.",
  banjir: "Akumulasi hujan sehari tinggi. Waspadai banjir, banjir bandang, dan tanah longsor, terutama di hilir sungai dan lereng.",
  angin: "Amankan benda yang mudah terbang, jauhi pohon besar, baliho, dan bangunan rapuh. Nelayan dan kapal kecil sebaiknya tidak melaut.",
  petir: "Hindari tempat terbuka, jangan berteduh di bawah pohon, dan cabut peralatan listrik saat petir.",
  panas: "Minum air cukup, hindari aktivitas berat di luar pukul 10.00 sampai 16.00, lindungi anak dan lansia.",
  siklon: "Tekanan rendah dengan angin kencang, tanda bibit atau siklon tropis. Pantau informasi resmi BMKG dan siapkan rencana evakuasi.",
  pandang: "Kabut tebal, jarak pandang di bawah 200 m, berbahaya untuk berkendara, pelayaran, dan penerbangan. Nyalakan lampu dan kurangi kecepatan.",
};
function lnPeringatanDini(r, jamKeDepan = 48) {
  const kini = Date.now(), batas = kini + jamKeDepan * 3600000;
  const kejadian = [];
  const tambah = (jenis, ikon, tingkat, l, nilai, satuan, judul) => {
    if (!tingkat) return;
    const akhir = new Date(l.iso).getTime() + l.dt * 3600000;
    const lalu = kejadian.find((e) => e.jenis === jenis && e.akhirMs >= new Date(l.iso).getTime() - 1);
    if (lalu) {
      lalu.akhirMs = Math.max(lalu.akhirMs, akhir);
      if (tingkat > lalu.tingkat) { lalu.tingkat = tingkat; lalu.judul = judul; }
      if (nilai > lalu.puncak) { lalu.puncak = nilai; lalu.puncakIso = l.iso; }
      return;
    }
    kejadian.push({ jenis, ikon, tingkat, judul, satuan, mulaiIso: l.iso, mulaiMs: new Date(l.iso).getTime(), akhirMs: akhir,
                    puncak: nilai, puncakIso: l.iso, saran: LN_SARAN[jenis] });
  };
  for (const l of r.langkah) {
    const t = new Date(l.iso).getTime();
    if (t + l.dt * 3600000 < kini || t > batas) continue;
    if (l.r != null) tambah("hujan", "rainy_heavy", l.r >= 50 ? 3 : l.r >= 20 ? 2 : l.r >= 10 ? 1 : 0, l, l.r, "mm/jam",
      l.r >= 50 ? "Hujan ekstrem" : l.r >= 20 ? "Hujan sangat lebat" : "Hujan lebat");
    const kuat = Math.max(l.g ?? 0, l.w ?? 0);
    tambah("angin", "storm", kuat >= 48 ? 3 : kuat >= 34 ? 2 : kuat >= 25 ? 1 : 0, l, kuat, "knot",
      kuat >= 48 ? "Angin badai" : kuat >= 34 ? "Angin sangat kencang" : "Angin kencang");
    if (l.cape != null && l.r != null)
      tambah("petir", "thunderstorm", l.cape >= 3000 && l.r >= 10 ? 2 : l.cape >= 2000 && l.r >= 5 ? 1 : 0, l, l.cape, "J/kg",
        "Badai petir");
    if (l.terasa != null) tambah("panas", "heat", l.terasa >= 54 ? 3 : l.terasa >= 46 ? 2 : l.terasa >= 41 ? 1 : 0, l, l.terasa, "°C",
      "Panas ekstrem");
    if (l.p != null && l.w != null && l.p <= 1000 && l.w >= 34) tambah("siklon", "cyclone", 3, l, l.w, "knot", "Potensi siklon tropis");
    if (l.v != null) tambah("pandang", "foggy", l.v < 0.2 ? 1 : 0, l, -l.v, "km", "Jarak pandang sangat pendek");
  }
  for (const h of r.hari) {
    const ms = h.langkah.map((l) => new Date(l.iso).getTime());
    if (Math.max(...ms) < kini || Math.min(...ms) > batas) continue;
    const tk = h.hujan >= 150 ? 3 : h.hujan >= 100 ? 2 : h.hujan >= 50 ? 1 : 0;
    if (tk) kejadian.push({ jenis: "banjir", ikon: "flood", tingkat: tk, judul: tk >= 2 ? "Potensi banjir dan longsor" : "Hujan lebat seharian",
      satuan: "mm/hari", mulaiIso: h.langkah[0].iso, mulaiMs: ms[0], akhirMs: ms[ms.length - 1] + 3600000,
      puncak: h.hujan, puncakIso: h.langkah[0].iso, saran: LN_SARAN.banjir });
  }
  for (const e of kejadian) if (e.jenis === "pandang") e.puncak = -e.puncak;
  return kejadian.sort((a, b) => b.tingkat - a.tingkat || a.mulaiMs - b.mulaiMs);
}
function lnRentangJam(e, zona) {
  const a = lnLokal(new Date(e.mulaiMs).toISOString(), zona), b = lnLokal(new Date(e.akhirMs).toISOString(), zona);
  const hari = (d) => LN_HARI[d.getUTCDay()] + " " + d.getUTCDate();
  const sama = a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10);
  return `${hari(a)} ${lnJam(a)}–${sama ? "" : hari(b) + " "}${lnJam(b)} ${zona.nama}`;
}

/* ===================== KISI GPS =====================
   kisi_titik.bin menyimpan deret prakiraan SETIAP sel 0,25 derajat di kotak
   Indonesia. Satu sel diminta lewat HTTP Range, sekitar 2 KB, bukan seluruh
   berkas belasan megabita. Kalau server tidak melayani Range, permintaan
   dibatalkan dan pemanggil mundur ke kota terdekat. */
let _lnKisiMeta = null;
async function lnAmbilKisiMeta() {
  if (!_lnKisiMeta) _lnKisiMeta = fetch(LN_DATA + "kisi_titik.json", { cache: "no-store" })
    .then((r) => { if (!r.ok) throw new Error("kisi_titik.json HTTP " + r.status); return r.json(); })
    .catch((e) => { _lnKisiMeta = null; throw e; });
  return _lnKisiMeta;
}
async function lnAmbilSel(lat, lon) {
  const m = await lnAmbilKisiMeta();
  const c = Math.round((lon - m.west) / m.dx), r = Math.round((m.north - lat) / m.dy);
  if (c < 0 || c >= m.nx || r < 0 || r >= m.ny) throw new Error("di luar kotak Indonesia");
  const nv = m.vars.length, nt = m.times.length, panjang = nv * nt * 2;
  const awal = (r * m.nx + c) * panjang;
  const henti = new AbortController();
  const res = await fetch(LN_DATA + "kisi_titik.bin", { headers: { Range: `bytes=${awal}-${awal + panjang - 1}` }, signal: henti.signal });
  if (res.status !== 206) { henti.abort(); throw new Error("server tidak melayani Range (HTTP " + res.status + ")"); }
  const buf = await res.arrayBuffer();
  const dv = new DataView(buf);
  const seri = {};
  m.vars.forEach((v, j) => {
    seri[v] = Array.from({ length: nt }, (_, t) => {
      const x = dv.getInt16((j * nt + t) * 2, true);
      return x === m.missing ? null : x / m.scale[v];
    });
  });
  return { seri, times: m.times, latSel: m.north - r * m.dy, lonSel: m.west + c * m.dx };
}
/* Jarak dua titik di permukaan bumi, kilometer. */
function lnJarakKm(a1, o1, a2, o2) {
  const R = 6371, rad = Math.PI / 180;
  const x = Math.sin((a2 - a1) * rad / 2) ** 2 + Math.cos(a1 * rad) * Math.cos(a2 * rad) * Math.sin((o2 - o1) * rad / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

/* Kalimat ringkasan satu hari, ditulis untuk pembaca awam. */
function lnKalimatHari(h, zona) {
  const z = zona.nama, bag = [];
  const hujan = h.langkah.filter((l) => l.r != null && l.r >= 0.5);
  if (!hujan.length) {
    bag.push(h.awan != null && h.awan >= 70 ? "Berawan tanpa hujan berarti." : "Umumnya cerah sampai berawan, tanpa hujan berarti.");
  } else {
    const mulai = hujan[0], puncak = hujan.reduce((a, b) => (b.r > a.r ? b : a));
    bag.push(`${h.kategori.kata} diperkirakan mulai sekitar pukul ${lnJam(mulai.lok)} ${z}, paling deras sekitar ${lnJam(puncak.lok)} ${z} (${angka(puncak.r)} mm/jam, ${lnHujanJam(puncak.r).kata.toLowerCase()}).`);
    bag.push(`Total ${angka(h.hujan, 0)} mm dalam sehari.`);
    if (h.capeMaks >= 1500 && h.hujanPuncak >= 5) bag.push("Udara cukup labil, hujan bisa disertai petir dan angin kencang sesaat.");
  }
  if (h.min != null) {
    let suhu = `Suhu ${angka(h.min, 0)}–${angka(h.max, 0)} °C`;
    if (h.terasaMaks > h.max + 1) suhu += `, terasa hingga ${angka(h.terasaMaks, 0)} °C karena lembap`;
    bag.push(suhu + ".");
  }
  const anginDom = h.langkah.filter((l) => l.w != null).reduce((a, b) => (b.w > (a ? a.w : -1) ? b : a), null);
  if (anginDom) bag.push(`Angin ${lnAnginKata(h.anginMaks).toLowerCase()}, paling kencang ${angka(h.anginMaks, 0)} knot dari arah ${lnArah(anginDom.d)}.`);
  return bag.join(" ");
}

/* Peringatan sederhana dari ambang umum. Bukan peringatan resmi BMKG. */
function lnPeringatan(h) {
  const p = [];
  if (h.hujan >= 50 || h.hujanPuncak >= 10) p.push({ ikon: "flood", kata: "Waspada hujan lebat" });
  if (h.anginMaks >= 22) p.push({ ikon: "air", kata: "Waspada angin kencang" });
  if (h.capeMaks >= 2000 && h.hujanPuncak >= 5) p.push({ ikon: "bolt", kata: "Potensi badai petir" });
  const panas = lnWaspadaPanas(h.terasaMaks);
  if (panas) p.push({ ikon: "heat", kata: "Panas: " + panas.split(",")[0].toLowerCase() });
  return p;
}

/* ===================== GERBANG LOGIN =====================
   Situs statis tidak bisa benar benar mengunci berkas, jadi ini pintu depan
   tampilan saja: isi halaman disembunyikan sampai pengunjung masuk Google.
   Kelas ln-terkunci dipasang SEGERA (skrip ini di <head>) supaya isi halaman
   tidak sempat berkedip sebelum gerbangnya muncul. */
const LN_HALAMAN_BEBAS = ["beranda", "akun", "privasi"];
/* Beranda bebas login supaya Google bisa membaca isinya. Kelas ln-terkunci
   dipasang sebelum <body> ada, jadi Beranda dikenali dari alamatnya. */
const _lnAlamatBebas = () => /(^|\/)(index|akun|privasi)?(\.html)?$/.test(location.pathname);
function lnBukaJwt(jwt) {
  const b64 = jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  const biner = atob(b64.padEnd(b64.length + (4 - b64.length % 4) % 4, "="));
  return JSON.parse(decodeURIComponent([...biner].map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0")).join("")));
}
let _lnGisJanji = null;
function lnMuatGis() {
  if (!_lnGisJanji) _lnGisJanji = new Promise((ok, gagal) => {
    if (window.google && google.accounts) return ok();
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = ok;
    s.onerror = () => { _lnGisJanji = null; gagal(new Error("GIS gagal dimuat")); };
    document.head.appendChild(s);
  });
  return _lnGisJanji;
}
const _lnPerluGerbang = () => SITUS.googleClientId && SITUS.wajibMasuk && !lnAkun();
if (_lnPerluGerbang() && !_lnAlamatBebas()) document.documentElement.classList.add("ln-terkunci");

/* SOROTAN MENU yang bergeser. Header tetap di atas (sticky). Pil warna di
   belakang menu meluncur ke samping:
   - antarhalaman, dari item halaman sebelumnya ke halaman sekarang
     (posisi asalnya disimpan di sessionStorage ln-sorot-dari);
   - di Beranda, mengikuti bagian yang sedang dibaca. Bagian halaman ditandai
     data-sorot="beranda|peta|data|tentang" di index.html. */
function lnTautanMenu(nav) { return [...nav.querySelectorAll("a")]; }
function lnGeserSorot(nav, a, langsung) {
  let pil = nav.querySelector(".nav-sorot");
  if (!pil) { pil = document.createElement("span"); pil.className = "nav-sorot"; pil.setAttribute("aria-hidden", "true"); nav.prepend(pil); }
  nav.classList.add("ada-sorot");
  lnTautanMenu(nav).forEach((x) => x.classList.toggle("nav-aktif", x === a));
  if (!a || !a.offsetWidth) { pil.style.opacity = "0"; return; }
  if (langsung) pil.style.transition = "none";
  pil.style.opacity = "1";
  pil.style.width = a.offsetWidth + "px";
  pil.style.transform = `translateX(${a.offsetLeft}px)`;
  if (langsung) { void pil.offsetWidth; pil.style.transition = ""; }
}
function lnPasangSorot() {
  document.querySelectorAll("[data-nav]").forEach((nav) => {
    const semua = lnTautanMenu(nav);
    const kini = nav.querySelector('a[aria-current="page"]');
    // Mulai dari item halaman sebelumnya, lalu meluncur ke halaman ini.
    const dari = +sessionStorage.getItem("ln-sorot-dari");
    const asal = Number.isInteger(dari) && semua[dari] && sessionStorage.getItem("ln-sorot-dari") !== null ? semua[dari] : kini;
    lnGeserSorot(nav, asal, true);
    sessionStorage.removeItem("ln-sorot-dari");
    requestAnimationFrame(() => requestAnimationFrame(() => lnGeserSorot(nav, nav._sorotBagian || kini)));
    semua.forEach((a) => a.addEventListener("click", () => {
      const aktif = nav.querySelector("a.nav-aktif");
      sessionStorage.setItem("ln-sorot-dari", String(Math.max(0, semua.indexOf(aktif))));
    }));
    window.addEventListener("resize", () => lnGeserSorot(nav, nav.querySelector("a.nav-aktif"), true));
    // Lebar item berubah waktu font Geologica selesai termuat (atau label
    // disembunyikan di layar sempit), jadi pil diukur ulang tiap kali.
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => lnGeserSorot(nav, nav.querySelector("a.nav-aktif"), true));
      semua.forEach((a) => ro.observe(a));
    }
  });
  // Beranda: ikuti bagian yang sedang dibaca.
  const bagian = [...document.querySelectorAll("[data-sorot]")];
  if (!bagian.length) return;
  let antre = false;
  const periksa = () => {
    antre = false;
    const garis = window.innerHeight * 0.4;
    let kunci = bagian[0].dataset.sorot;
    for (const b of bagian) if (b.getBoundingClientRect().top <= garis) kunci = b.dataset.sorot;
    // Paling bawah halaman: bagian terakhir, walau pendek.
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) kunci = bagian[bagian.length - 1].dataset.sorot;
    document.querySelectorAll("[data-nav]").forEach((nav) => {
      const a = nav.querySelector(`a[data-kunci="${kunci}"]`);
      nav._sorotBagian = a;
      if (a && !a.classList.contains("nav-aktif")) lnGeserSorot(nav, a);
    });
  };
  window.addEventListener("scroll", () => { if (!antre) { antre = true; requestAnimationFrame(periksa); } }, { passive: true });
  periksa();
}

/* Satu penangan login Google, dipakai gerbang dan ajakan masuk di Beranda. */
function lnPasangTombolGoogle(wadah, sesudah) {
  lnMuatGis().then(() => {
    google.accounts.id.initialize({
      client_id: SITUS.googleClientId,
      callback: (jawab) => {
        const d = lnBukaJwt(jawab.credential);
        lnSimpanAkun({ nama: d.name || d.email, email: d.email, foto: d.picture || "", masuk: new Date().toISOString() });
        sesudah();
        pasangMenu();
        lnPasangSorot();
        window.dispatchEvent(new Event("resize"));
      },
    });
    google.accounts.id.renderButton(wadah, { theme: "outline", size: "large", shape: "pill", text: "signin_with", locale: "id", width: 260 });
    google.accounts.id.prompt();
  }).catch(() => {
    wadah.innerHTML = '<span class="ln-gerbang-muat">Layanan login Google tidak bisa dimuat. Periksa koneksi lalu muat ulang halaman.</span>';
  });
}

/* Beranda terbuka untuk semua orang. Pengunjung yang belum masuk diajak
   mengaitkan akun Google-nya, sebab Peta, Data, dan Penerbangan menuntutnya. */
function lnAjakMasukBeranda() {
  const aksi = document.querySelector(".ln-hero-aksi");
  if (!aksi || !_lnPerluGerbang()) return;
  const k = document.createElement("div");
  k.className = "ln-ajak-masuk";
  k.innerHTML = `<p><span class="material-symbols-outlined">lock_open</span>
      <span><b>Masuk dengan akun Google</b> untuk membuka Peta, Data, dan Penerbangan. Hanya nama, email, dan foto yang dipakai,
      disimpan di browser ini saja. <a href="privasi.html">Kebijakan privasi</a></span></p>
    <div class="ln-ajak-tombol"><span class="ln-gerbang-muat">Memuat tombol login…</span></div>`;
  aksi.after(k);
  lnPasangTombolGoogle(k.querySelector(".ln-ajak-tombol"), () => k.remove());
}

function lnPasangGerbang() {
  const halaman = document.body.dataset.halaman || "";
  if (!_lnPerluGerbang() || LN_HALAMAN_BEBAS.includes(halaman)) {
    document.documentElement.classList.remove("ln-terkunci");
    return;
  }
  const g = document.createElement("div");
  g.id = "ln-gerbang";
  g.setAttribute("role", "dialog");
  g.setAttribute("aria-modal", "true");
  g.innerHTML = `
    <div class="ln-gerbang-kartu">
      <img class="ln-logo ln-logo--besar" src="img/logo-nusantara.png" alt="Nusantara Weather Forecast" width="720" height="235" />
      <h1>${lnAman(SITUS.nama)}</h1>
      <p>${lnAman(SITUS.sub)}</p>
      <div class="ln-gerbang-pisah"></div>
      <p class="ln-gerbang-ajak">Masuk dengan akun Google untuk melanjutkan.</p>
      <div id="ln-gerbang-tombol"><span class="ln-gerbang-muat">Memuat tombol login…</span></div>
      <small>Hanya nama, email, dan foto yang dipakai, disimpan di browser ini saja.
        <a href="privasi.html">Kebijakan privasi</a> · <a href="index.html">Kembali ke Beranda</a></small>
    </div>`;
  document.body.appendChild(g);
  lnPasangTombolGoogle(document.getElementById("ln-gerbang-tombol"), () => {
    g.remove();
    document.documentElement.classList.remove("ln-terkunci");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  pasangMenu(); lnPasangSorot(); lnPasangGerbang();
  if (document.body.dataset.halaman === "beranda") lnAjakMasukBeranda();
});
