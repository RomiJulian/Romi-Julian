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
      return `<a class="nav-item" href="${href}"${aktif} title="${m.label}">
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
  const [nama, lat, lon] = titik.places[i];
  const zona = lnZona(lon);
  const s = (v) => (titik.series[v] ? titik.series[v][i] : titik.times.map(() => null));
  const T = s("temp"), R = s("rain"), W = s("wind"), D = s("wdir"), H = s("rh"),
        C = s("cloud"), P = s("pres"), K = s("cape");
  const langkah = titik.times.map((iso, k) => {
    const lok = lnLokal(iso, zona), jam = lok.getUTCHours();
    const malam = jam < 6 || jam >= 18;
    return { k, iso, lok, jam, malam, t: T[k], r: R[k], w: W[k], d: D[k], h: H[k], c: C[k], p: P[k], cape: K[k],
             terasa: lnTerasa(T[k], H[k]), kondisi: lnKondisi(R[k], C[k], K[k], malam) };
  });
  const hari = [];
  for (const l of langkah) {
    const kunci = l.lok.toISOString().slice(0, 10);
    let h = hari[hari.length - 1];
    if (!h || h.kunci !== kunci) { h = { kunci, lok: l.lok, langkah: [] }; hari.push(h); }
    h.langkah.push(l);
  }
  for (const h of hari) {
    const ada = (a) => a.filter((x) => x != null);
    const t = ada(h.langkah.map((l) => l.t));
    h.min = t.length ? Math.min(...t) : null;
    h.max = t.length ? Math.max(...t) : null;
    // Laju sesaat tiap 3 jam dikali 3 jam, sama dengan cara pipeline menjumlah akumulasi.
    h.hujan = ada(h.langkah.map((l) => l.r)).reduce((a, b) => a + b * 3, 0);
    h.hujanPuncak = Math.max(0, ...ada(h.langkah.map((l) => l.r)));
    h.anginMaks = Math.max(0, ...ada(h.langkah.map((l) => l.w)));
    h.terasaMaks = Math.max(...ada(h.langkah.map((l) => l.terasa)), -99);
    h.capeMaks = Math.max(0, ...ada(h.langkah.map((l) => l.cape)));
    const siang = h.langkah.filter((l) => !l.malam);
    const awan = ada((siang.length ? siang : h.langkah).map((l) => l.c));
    h.awan = awan.length ? awan.reduce((a, b) => a + b, 0) / awan.length : null;
    h.kategori = lnHujanHari(h.hujan);
    h.kondisi = lnKondisi(h.hujanPuncak, h.awan, h.capeMaks, false);
    h.lengkap = h.langkah.length >= 7;
  }
  return { nama, lat, lon, zona, langkah, hari };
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
const LN_HALAMAN_BEBAS = ["akun", "privasi"];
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
if (_lnPerluGerbang()) document.documentElement.classList.add("ln-terkunci");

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
      <img src="img/logo-langit-nusantara.svg" alt="" width="72" height="72" />
      <h1>${lnAman(SITUS.nama)}</h1>
      <p>${lnAman(SITUS.sub)}</p>
      <div class="ln-gerbang-pisah"></div>
      <p class="ln-gerbang-ajak">Masuk dengan akun Google untuk melanjutkan.</p>
      <div id="ln-gerbang-tombol"><span class="ln-gerbang-muat">Memuat tombol login…</span></div>
      <small>Hanya nama, email, dan foto yang dipakai, disimpan di browser ini saja.
        <a href="privasi.html">Kebijakan privasi</a></small>
    </div>`;
  document.body.appendChild(g);
  lnMuatGis().then(() => {
    google.accounts.id.initialize({
      client_id: SITUS.googleClientId,
      callback: (jawab) => {
        const d = lnBukaJwt(jawab.credential);
        lnSimpanAkun({ nama: d.name || d.email, email: d.email, foto: d.picture || "", masuk: new Date().toISOString() });
        g.remove();
        document.documentElement.classList.remove("ln-terkunci");
        pasangMenu();
        // Peta dan grafik dihitung waktu tersembunyi, ukurannya perlu disegarkan.
        window.dispatchEvent(new Event("resize"));
      },
    });
    google.accounts.id.renderButton(document.getElementById("ln-gerbang-tombol"),
      { theme: "filled_black", size: "large", shape: "pill", text: "signin_with", locale: "id", width: 260 });
    google.accounts.id.prompt();
  }).catch(() => {
    document.getElementById("ln-gerbang-tombol").innerHTML =
      '<span class="ln-gerbang-muat">Layanan login Google tidak bisa dimuat. Periksa koneksi lalu muat ulang halaman.</span>';
  });
}

document.addEventListener("DOMContentLoaded", () => { pasangMenu(); lnPasangGerbang(); });
