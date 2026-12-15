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
  // Profil pemilik, tampil di halaman Akun. Baris yang kosong tidak ditampilkan.
  pemilik: {
    nama: "Romi Julian",
    nim: "",
    prodi: "",
    github: "RomiJulian",
    repo: "Romi-Julian",
  },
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
    rinci: "Laju hujan tiap 3 jam dijumlahkan untuk satu tanggal UTC yang lengkap delapan langkah.",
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
};

const MENU = [
  { href: "index.html", label: "Beranda", ikon: "home", kunci: "beranda" },
  { href: "peta.html", label: "Peta", ikon: "map", kunci: "peta" },
  { href: "data.html", label: "Data", ikon: "dataset", kunci: "data" },
  { href: "index.html#tentang", label: "Tentang", ikon: "info", kunci: "tentang" },
];

/* Parameter favorit dari halaman Akun. Tombol Peta di menu langsung membuka
   parameter itu lewat hash #l=, yang memang dibaca app.js. */
function favorit() {
  try { return localStorage.getItem("ln-favorit") || ""; } catch { return ""; }
}

function pasangMenu() {
  const halaman = document.body.dataset.halaman || "";
  const fav = favorit();
  document.querySelectorAll("[data-nav]").forEach((nav) => {
    const tautan = MENU.map((m) => {
      let href = m.href;
      if (m.kunci === "peta" && fav && PARAMETER[fav]) href += "#l=" + fav;
      const aktif = m.kunci === halaman ? ' aria-current="page"' : "";
      return `<a class="nav-item" href="${href}"${aktif} title="${m.label}">
        <span class="material-symbols-outlined">${m.ikon}</span><span class="nav-lbl">${m.label}</span></a>`;
    }).join("");
    const akunAktif = halaman === "akun" ? ' aria-current="page"' : "";
    const inisial = SITUS.pemilik.nama.split(/\s+/).map((k) => k[0]).slice(0, 2).join("").toUpperCase();
    nav.innerHTML = `${tautan}<a class="nav-akun" href="akun.html"${akunAktif} title="Akun">
      <span class="nav-avatar">${inisial}</span><span class="nav-lbl">Akun</span></a>`;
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

document.addEventListener("DOMContentLoaded", pasangMenu);
