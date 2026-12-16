/* Panel prakiraan kota di halaman peta, pola windy.com.

   Kiri atas: kotak cari, suhu sekarang besar, lima kolom hari, kalimat
   ringkasan yang bisa dibaca orang awam, dan tabel per 3 jam.
   Kanan: daftar parameter berlabel dengan ikon bulat.

   Berkas ini TIDAK menggantikan apa pun di app.js. Tombol parameter kanan
   cuma meneruskan klik ke tombol .layer-btn asli, dan pindah waktu memakai
   showFrame() milik app.js. Data kotanya dari titik.json lewat situs.js.

   Dimuat SESUDAH app.js, jadi `map`, `frames`, `current`, `showFrame`,
   `setPlay`, dan `pickPlace` sudah ada. Semua nama global di sini berawalan
   ln, aturan yang sama dengan situs.js. */

const LN_KOTA_KUNCI = "ln-kota";
const LN_KOTA_BAWAAN = "Kota Bandar Lampung";
let lnTitik = null, lnTempatAktif = null, lnHariAktif = 0;

function lnEl(tag, kelas, html) {
  const e = document.createElement(tag);
  if (kelas) e.className = kelas;
  if (html != null) e.innerHTML = html;
  return e;
}
const lnIkon = (nama, kelas = "") => `<span class="material-symbols-outlined ${kelas}">${nama}</span>`;
const lnTetes = (n) => n ? `<span class="lnp-tetes" title="Tingkat hujan ${n} dari 5">${'<i></i>'.repeat(n)}</span>` : `<span class="lnp-tetes lnp-tetes--nol"></span>`;

/* ---------- kerangka panel ---------- */
function lnBangunPanel() {
  const ui = document.getElementById("ui");
  if (!ui || document.getElementById("lnp")) return;
  const p = lnEl("section", "lnp");
  p.id = "lnp";
  p.setAttribute("aria-label", "Prakiraan kota");
  p.innerHTML = `
    <div class="lnp-cari"></div>
    <div class="lnp-isi" id="lnp-isi">
      <div class="lnp-pesan">Memuat prakiraan kota…</div>
    </div>`;
  ui.appendChild(p);
  // Di HP panel mulai terlipat, cukup nama kota dan suhu sekarang.
  if (innerWidth <= 640) p.classList.add("lnp--lipat");
  // Kotak cari asli dipindah ke dalam panel. Pendengarnya di app.js menempel
  // pada elemennya, jadi tetap bekerja di tempat baru.
  const sw = document.querySelector(".search-wrap");
  if (sw) p.querySelector(".lnp-cari").appendChild(sw);
  const inp = document.getElementById("search-input");
  if (inp) inp.placeholder = "Cari kota atau kabupaten, mis. Bandar Lampung";
  // Tombol lipat untuk layar kecil.
  const lipat = lnEl("button", "lnp-lipat", lnIkon("expand_less"));
  lipat.type = "button";
  lipat.title = "Lipat panel";
  if (innerWidth <= 640) lipat.innerHTML = lnIkon("expand_more");
  lipat.addEventListener("click", () => {
    const tutup = p.classList.toggle("lnp--lipat");
    lipat.innerHTML = lnIkon(tutup ? "expand_more" : "expand_less");
  });
  p.querySelector(".lnp-cari").appendChild(lipat);
}

/* ---------- daftar parameter kanan, pola windy ---------- */
const LN_WARNA_LAPISAN = {
  wind_surface: "linear-gradient(135deg,#3b82f6,#22c55e,#eab308)",
  rain_surface: "linear-gradient(135deg,#1e3a8a,#06b6d4,#a3e635)",
  rain_accum_surface: "linear-gradient(135deg,#0ea5e9,#facc15,#ef4444)",
  temp_surface: "linear-gradient(135deg,#7c3aed,#22c55e,#f97316,#dc2626)",
  humidity_surface: "linear-gradient(135deg,#f59e0b,#14b8a6,#2563eb)",
  cloud_surface: "linear-gradient(135deg,#334155,#cbd5e1)",
  pressure_surface: "linear-gradient(135deg,#a855f7,#38bdf8,#f472b6)",
  storm_potential: "linear-gradient(135deg,#16a34a,#facc15,#dc2626,#7e22ce)",
  cin_surface: "linear-gradient(135deg,#1e293b,#64748b,#e2e8f0)",
};
function lnBangunLapisan() {
  const alat = document.querySelector(".alat");
  if (!alat || document.getElementById("lnl")) return;
  const daftar = lnEl("div", "lnl");
  daftar.id = "lnl";
  daftar.setAttribute("role", "list");
  for (const btn of document.querySelectorAll(".layers .layer-btn[data-layer]")) {
    const kunci = btn.dataset.layer, info = PARAMETER[kunci] || {};
    const b = lnEl("button", "lnl-item",
      `<span class="lnl-nama">${info.nama || btn.dataset.tip}</span>
       <span class="lnl-bulat" style="background:${LN_WARNA_LAPISAN[kunci] || "#334155"}">${lnIkon(info.ikon || "layers")}</span>`);
    b.type = "button";
    b.dataset.lapisan = kunci;
    b.title = info.ringkas || "";
    b.addEventListener("click", () => btn.click());
    daftar.appendChild(b);
  }
  alat.appendChild(daftar);
  // Ikut keadaan tombol asli: menyala, redup, atau disembunyikan app.js.
  const sinkron = () => {
    for (const b of daftar.children) {
      const asli = document.querySelector(`.layers .layer-btn[data-layer="${b.dataset.lapisan}"]`);
      if (!asli) continue;
      b.classList.toggle("aktif", asli.classList.contains("active"));
      b.classList.toggle("redup", asli.classList.contains("disabled"));
    }
  };
  new MutationObserver(sinkron).observe(document.querySelector(".layers"), { subtree: true, attributes: true, attributeFilter: ["class"] });
  sinkron();
}

/* ---------- isi panel ---------- */
function lnIndeksSekarang(r) {
  const kini = Date.now();
  let terbaik = 0;
  r.langkah.forEach((l, k) => {
    if (Math.abs(new Date(l.iso) - kini) < Math.abs(new Date(r.langkah[terbaik].iso) - kini)) terbaik = k;
  });
  return terbaik;
}

function lnLompatKe(iso) {
  /* Geser slider peta ke waktu ini. Lapisan akumulasi harian punya bingkai
     per tanggal, jadi dicari yang terdekat, bukan yang persis sama. */
  if (typeof frames === "undefined" || !frames.length) return;
  const t = new Date(iso).getTime();
  let terbaik = 0;
  frames.forEach((f, k) => {
    if (Math.abs(new Date(f.valid_time) - t) < Math.abs(new Date(frames[terbaik].valid_time) - t)) terbaik = k;
  });
  if (typeof setPlay === "function") setPlay(false);
  if (typeof showFrame === "function") showFrame(terbaik);
  if (typeof updateHash === "function") updateHash();
}

function lnGambar() {
  const isi = document.getElementById("lnp-isi");
  if (!isi || !lnTitik || lnTempatAktif == null) return;
  const r = lnRingkasTempat(lnTitik, lnTempatAktif);
  const z = r.zona.nama;
  const now = r.langkah[lnIndeksSekarang(r)];
  const hariIni = r.hari[0];
  if (lnHariAktif >= r.hari.length) lnHariAktif = 0;
  const hariPilih = r.hari[lnHariAktif];
  const nm = r.nama.replace(/^(Kabupaten|Kota) /, "");
  const jenis = r.nama.startsWith("Kota") ? "Kota" : "Kabupaten";

  const kolomHari = r.hari.map((h, k) => `
    <button type="button" class="lnp-hari${k === lnHariAktif ? " aktif" : ""}${h.lengkap ? "" : " sebagian"}" data-hari="${k}"
      title="${LN_HARI_PANJANG[h.lok.getUTCDay()]}: ${h.kondisi.kata}, hujan ${angka(h.hujan, 0)} mm${h.lengkap ? "" : " (data sebagian hari)"}">
      <span class="lnp-hari-nama">${k === 0 ? "Hari ini" : LN_HARI[h.lok.getUTCDay()]}</span>
      ${lnIkon(h.kondisi.ikon, "lnp-hari-ikon " + h.kondisi.kelas)}
      <span class="lnp-hari-suhu"><b>${angka(h.max, 0)}°</b> ${angka(h.min, 0)}°</span>
      ${lnTetes(h.kategori.tingkat)}
      <span class="lnp-hari-mm">${h.hujan >= 0.5 ? angka(h.hujan, 0) + " mm" : "&nbsp;"}</span>
    </button>`).join("");

  const peringatan = lnPeringatan(hariPilih);
  const tabel = hariPilih.langkah.map((l) => `
    <button type="button" class="lnp-jam${l.malam ? " malam" : ""}" data-iso="${l.iso}" title="Tampilkan ${lnJam(l.lok)} ${z} di peta">
      <span class="lnp-j">${lnJam(l.lok)}</span>
      ${lnIkon(l.kondisi.ikon, "lnp-j-ikon " + l.kondisi.kelas)}
      <span class="lnp-j-t">${angka(l.t, 0)}°</span>
      <span class="lnp-j-r${l.r >= 1 ? " basah" : ""}">${l.r == null ? "—" : angka(l.r, 1)}</span>
      <span class="lnp-j-w"><i style="transform:rotate(${(l.d ?? 0) + 180}deg)">${lnIkon("navigation")}</i>${angka(l.w, 0)}</span>
      <span class="lnp-j-h">${angka(l.h, 0)}%</span>
      <span class="lnp-j-c">${angka(l.c, 0)}%</span>
    </button>`).join("");

  isi.innerHTML = `
    <header class="lnp-kepala">
      <div>
        <div class="lnp-jenis">${jenis} · ${r.lat.toFixed(2)}°, ${r.lon.toFixed(2)}° · ${z}</div>
        <h2 class="lnp-nama">${nm}</h2>
      </div>
      <button type="button" class="lnp-simpan" id="lnp-simpan" title="Jadikan kota bawaan">${lnIkon(localStorage.getItem(LN_KOTA_KUNCI) === r.nama ? "bookmark_added" : "bookmark_add")}</button>
    </header>

    <div class="lnp-kini">
      <div class="lnp-kini-suhu">${angka(now.t, 0)}<sup>°C</sup></div>
      <div class="lnp-kini-ket">
        <div class="lnp-kini-kondisi">${lnIkon(now.kondisi.ikon, now.kondisi.kelas)} ${now.kondisi.kata}</div>
        <div>Terasa <b>${angka(now.terasa, 0)}°</b> · Lembap <b>${angka(now.h, 0)}%</b></div>
        <div>Angin <b>${angka(now.w, 0)} kt</b> dari ${lnArah(now.d)} · ${lnAnginKata(now.w).toLowerCase()}</div>
        <div class="lnp-redup">Prakiraan pukul ${lnJam(now.lok)} ${z}, ${LN_HARI_PANJANG[now.lok.getUTCDay()]} ${now.lok.getUTCDate()} ${LN_BULAN[now.lok.getUTCMonth()]}</div>
      </div>
    </div>

    <div class="lnp-harian" role="tablist">${kolomHari}</div>

    <div class="lnp-ringkas">
      <div class="lnp-ringkas-judul">${lnHariAktif === 0 ? "Hari ini" : LN_HARI_PANJANG[hariPilih.lok.getUTCDay()] + " " + hariPilih.lok.getUTCDate() + " " + LN_BULAN[hariPilih.lok.getUTCMonth()]}
        <span class="lnp-label lnp-label--${hariPilih.kategori.tingkat}">${hariPilih.kategori.kata}</span></div>
      <p>${lnKalimatHari(hariPilih, r.zona)}</p>
      ${peringatan.length ? `<ul class="lnp-waspada">${peringatan.map((w) => `<li>${lnIkon(w.ikon)}${w.kata}</li>`).join("")}</ul>` : ""}
    </div>

    <details class="lnp-detail" ${localStorage.getItem("ln-detail") === "0" ? "" : "open"}>
      <summary>${lnIkon("schedule")} Per 3 jam, waktu ${z} <span class="lnp-redup">· klik untuk lihat di peta</span></summary>
      <div class="lnp-tabel">
        <div class="lnp-jam lnp-jam--kepala" aria-hidden="true">
          <span>Jam</span><span>&nbsp;</span><span>Suhu</span><span>mm/j</span><span>kt</span><span>RH</span><span>Awan</span>
        </div>
        ${tabel}
      </div>
    </details>

    <details class="lnp-detail lnp-baca">
      <summary>${lnIkon("help")} Cara membaca angka ini</summary>
      <dl>
        <dt>Hujan per jam (BMKG)</dt>
        <dd>Gerimis &lt;1 · ringan 1–5 · sedang 5–10 · lebat 10–20 · sangat lebat &gt;20 mm/jam.</dd>
        <dt>Hujan sehari (BMKG)</dt>
        <dd>Ringan 0,5–20 · sedang 20–50 · lebat 50–100 · sangat lebat 100–150 · ekstrem &gt;150 mm. Jumlah tetes biru di kolom hari mengikuti tingkat ini.</dd>
        <dt>Terasa</dt>
        <dd>Indeks panas: suhu udara ditambah efek kelembapan. Di atas 41 °C tubuh mulai sulit mendinginkan diri.</dd>
        <dt>Angin</dt>
        <dd>Dalam knot (1 kt ≈ 1,85 km/jam), arah adalah asal datangnya angin. Panah menunjuk ke mana angin bertiup.</dd>
        <dt>Petir</dt>
        <dd>Ikon petir muncul bila hujan ≥5 mm/jam dan CAPE ≥1500 J/kg, tanda udara labil.</dd>
        <dt>Batasnya</dt>
        <dd>GFS memakai kisi ±28 km, jadi angka ini rata rata satu kotak, bukan titik pengamatan. Hujan lokal yang singkat bisa terlewat, dan suhunya cenderung lebih rendah dari termometer di kota. Untuk peringatan resmi selalu rujuk BMKG.</dd>
      </dl>
    </details>

    <footer class="lnp-kaki">GFS NOAA · run ${wib(lnTitik.run_time, "tanggal")} ${wib(lnTitik.run_time, "jam")} · diperbarui ${sejak(lnTitik.generated_at)}</footer>`;

  isi.querySelectorAll(".lnp-hari").forEach((b) => b.addEventListener("click", () => {
    lnHariAktif = +b.dataset.hari;
    lnGambar();
    const h = r.hari[lnHariAktif];
    const siang = h.langkah.find((l) => l.jam >= 12) || h.langkah[0];
    lnLompatKe(siang.iso);
  }));
  isi.querySelectorAll(".lnp-jam[data-iso]").forEach((b) => b.addEventListener("click", () => {
    isi.querySelectorAll(".lnp-jam.aktif").forEach((x) => x.classList.remove("aktif"));
    b.classList.add("aktif");
    lnLompatKe(b.dataset.iso);
  }));
  isi.querySelector(".lnp-detail")?.addEventListener("toggle", (e) => localStorage.setItem("ln-detail", e.target.open ? "1" : "0"));
  document.getElementById("lnp-simpan")?.addEventListener("click", () => {
    localStorage.setItem(LN_KOTA_KUNCI, r.nama);
    lnGambar();
  });
}

/* Dipanggil pickPlace di app.js setiap kali sebuah kota dipilih. */
function lnBukaKota(nama) {
  if (!lnTitik) return;
  const i = lnTitik.places.findIndex((p) => p[0] === nama);
  if (i < 0) return;
  lnTempatAktif = i;
  lnHariAktif = 0;
  lnGambar();
}

/* Klik di peta memilih kota atau kabupaten terdekat dalam radius sekitar
   satu derajat. Lebih jauh dari itu, misalnya di tengah laut, tidak ada titik
   yang bisa dipakai, jadi klik diabaikan. */
function lnKlikPeta(e) {
  if (!lnTitik) return;
  const { lat, lng } = e.latlng;
  let terbaik = -1, jarak = Infinity;
  lnTitik.places.forEach((p, k) => {
    const d = (p[1] - lat) ** 2 + ((p[2] - lng) * Math.cos(lat * Math.PI / 180)) ** 2;
    if (d < jarak) { jarak = d; terbaik = k; }
  });
  if (terbaik < 0 || jarak > 1.0) return;
  const p = lnTitik.places[terbaik];
  if (typeof pickPlace === "function") pickPlace(p[1], p[2], p[0], { tanpaZoom: true });
  else lnBukaKota(p[0]);
}

async function lnMulaiPrakiraan() {
  lnBangunPanel();
  lnBangunLapisan();
  if (typeof map !== "undefined") map.on("click", lnKlikPeta);
  try {
    lnTitik = await lnAmbilTitik();
  } catch (e) {
    const isi = document.getElementById("lnp-isi");
    if (isi) isi.innerHTML = `<div class="lnp-pesan">${lnIkon("info")} Prakiraan kota belum tersedia.
      Jalankan workflow <b>Perbarui data</b> sekali lagi supaya berkas <code>titik.json</code> ikut dibuat.</div>`;
    return;
  }
  const simpan = localStorage.getItem(LN_KOTA_KUNCI);
  const nama = lnTitik.places.some((p) => p[0] === simpan) ? simpan : LN_KOTA_BAWAAN;
  const p = lnTitik.places.find((x) => x[0] === nama) || lnTitik.places[0];
  if (typeof pickPlace === "function") pickPlace(p[1], p[2], p[0], { tanpaZoom: true });
  else lnBukaKota(p[0]);
  // Kotak cari dikosongkan lagi supaya siap diketik, nama kota sudah ada di judul panel.
  const inp = document.getElementById("search-input");
  if (inp) inp.value = "";
  // Jam "sekarang" bergeser, gambar ulang tiap 10 menit.
  setInterval(lnGambar, 600000);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", lnMulaiPrakiraan);
else lnMulaiPrakiraan();
