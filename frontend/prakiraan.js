/* Panel prakiraan kota di halaman peta, pola windy.com.

   Kiri atas: kotak cari, tombol lokasi GPS, suhu sekarang besar, peringatan
   dini, lima kolom hari, kalimat ringkasan, tabel per jam, dan kondisi
   penerbangan.
   Kanan: lonceng peringatan dini seluruh Indonesia dan daftar parameter
   berlabel dengan ikon bulat.

   Berkas ini TIDAK menggantikan apa pun di app.js. Tombol parameter kanan
   cuma meneruskan klik ke tombol .layer-btn asli, dan pindah waktu memakai
   showFrame() milik app.js. Data kotanya dari titik.json lewat situs.js.

   Dimuat SESUDAH app.js, jadi `map`, `frames`, `current`, `showFrame`,
   `setPlay`, dan `pickPlace` sudah ada. Semua nama global di sini berawalan
   ln, aturan yang sama dengan situs.js. */

const LN_KOTA_KUNCI = "ln-kota";
const LN_KOTA_BAWAAN = "Kota Bandar Lampung";
let lnTitik = null, lnTempatAktif = null, lnHariAktif = 0;
/* Sumber panel: kota/bandara dari titik.json, atau titik GPS dari kisi. */
let lnGps = null;            // { lat, lon, akurasi, r, dekat: {nama, km} }
let lnPenandaGps = null, lnLingkarGps = null;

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
  // Panel bisa diperkecil di semua ukuran layar supaya peta lega. Pilihan
  // terakhir diingat. Di HP bawaannya terlipat.
  const lipatSimpan = localStorage.getItem("ln-panel-lipat");
  if (lipatSimpan === "1" || (lipatSimpan === null && innerWidth <= 640)) p.classList.add("lnp--lipat");
  // Kotak cari asli dipindah ke dalam panel. Pendengarnya di app.js menempel
  // pada elemennya, jadi tetap bekerja di tempat baru.
  const sw = document.querySelector(".search-wrap");
  if (sw) p.querySelector(".lnp-cari").appendChild(sw);
  const inp = document.getElementById("search-input");
  if (inp) inp.placeholder = "Cari kota atau kabupaten, mis. Bandar Lampung";
  // Tombol lokasi saya, GPS perangkat.
  const gps = lnEl("button", "lnp-gps", lnIkon("my_location"));
  gps.type = "button";
  gps.id = "lnp-gps";
  gps.title = "Lokasi saya (GPS)";
  gps.addEventListener("click", () => lnCariLokasi(true));
  p.querySelector(".lnp-cari").appendChild(gps);
  // Tombol lipat untuk layar kecil.
  const lipat = lnEl("button", "lnp-lipat");
  lipat.type = "button";
  lipat.id = "lnp-lipat";
  const tandai = () => {
    const tutup = p.classList.contains("lnp--lipat");
    lipat.innerHTML = lnIkon(tutup ? "expand_more" : "expand_less");
    lipat.title = tutup ? "Buka panel prakiraan" : "Perkecil panel supaya peta lega";
    lipat.setAttribute("aria-expanded", String(!tutup));
  };
  lipat.addEventListener("click", () => {
    const tutup = p.classList.toggle("lnp--lipat");
    localStorage.setItem("ln-panel-lipat", tutup ? "1" : "0");
    tandai();
  });
  tandai();
  p.querySelector(".lnp-cari").appendChild(lipat);
  // Ringkasan baris tunggal saat terlipat bisa diklik untuk membuka lagi.
  p.querySelector(".lnp-isi").addEventListener("click", (e) => {
    if (!p.classList.contains("lnp--lipat") || e.target.closest("button")) return;
    p.classList.remove("lnp--lipat");
    localStorage.setItem("ln-panel-lipat", "0");
    tandai();
  });
}

/* ---------- MENU PARAMETER ----------
   Semua parameter dipilih dari satu menu berkelompok, menggantikan daftar
   kanan. Tombol asli .layer-btn di peta.html tetap sumber kebenaran: menu
   cuma mengklik tombol itu, jadi app.js tidak perlu tahu menu ini ada.
   Lapisan tanpa data diredupkan app.js dengan kelas .disabled, dan menu
   ikut membacanya. */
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
  gust_surface: "linear-gradient(135deg,#16a34a,#f59e0b,#dc2626)",
  visibility_surface: "linear-gradient(135deg,#c026d3,#ef4444,#38bdf8)",
  ceiling_surface: "linear-gradient(135deg,#0ea5e9,#6366f1,#c026d3)",
  pm25_surface: "linear-gradient(135deg,#22c55e,#3b82f6,#facc15,#dc2626)",
  pm10_surface: "linear-gradient(135deg,#16a34a,#60a5fa,#f59e0b)",
  so2_surface: "linear-gradient(135deg,#22c55e,#facc15,#7e22ce)",
  co_surface: "linear-gradient(135deg,#64748b,#f97316,#dc2626)",
  no2_surface: "linear-gradient(135deg,#0ea5e9,#facc15,#b91c1c)",
  o3_surface: "linear-gradient(135deg,#38bdf8,#a3e635,#f59e0b)",
  co2_surface: "linear-gradient(135deg,#3b82f6,#14b8a6,#f97316)",
  hcho_surface: "linear-gradient(135deg,#14b8a6,#facc15,#c026d3)",
  fire_weather: "linear-gradient(135deg,#16a34a,#facc15,#f97316,#b91c1c)",
};
const LN_MENU = [
  { judul: "Cuaca", ikon: "partly_cloudy_day", isi: ["wind_surface", "rain_surface", "rain_accum_surface", "temp_surface", "humidity_surface", "cloud_surface", "pressure_surface"] },
  { judul: "Badai", ikon: "thunderstorm", isi: ["storm_potential", "cin_surface"] },
  { judul: "Penerbangan", ikon: "flight", isi: ["gust_surface", "visibility_surface", "ceiling_surface"] },
  { judul: "Kualitas udara", ikon: "air", isi: ["pm25_surface", "pm10_surface", "so2_surface", "co_surface", "no2_surface", "o3_surface", "co2_surface", "hcho_surface"],
    catatan: "Prakiraan CAMS (Copernicus) lewat Open-Meteo, wilayah Indonesia." },
  { judul: "Kebakaran", ikon: "local_fire_department", isi: ["fire_weather", "@panas"],
    catatan: "Titik panas: deteksi satelit NASA FIRMS 48 jam terakhir, bisa dinyalakan bersama lapisan lain." },
];
function lnNamaLapisan(kunci) {
  const btn = document.querySelector(`.layers .layer-btn[data-layer="${kunci}"] .lb-txt`);
  return (PARAMETER[kunci] && PARAMETER[kunci].nama) || (btn ? btn.textContent.trim() : kunci);
}
function lnBangunMenu() {
  const alat = document.querySelector(".alat");
  if (!alat || document.getElementById("lnm-tombol")) return;
  const tombol = lnEl("button", "lnm-tombol", lnIkon("layers") + '<span class="lnm-label">Parameter</span><b id="lnm-aktif"></b>' + lnIkon("expand_more", "lnm-panah"));
  tombol.type = "button";
  tombol.id = "lnm-tombol";
  tombol.setAttribute("aria-haspopup", "true");
  tombol.setAttribute("aria-expanded", "false");
  alat.insertBefore(tombol, document.getElementById("lnw-tombol") || alat.firstChild);

  const panel = lnEl("section", "lnm-panel");
  panel.id = "lnm-panel";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Menu parameter");
  panel.innerHTML = `
    <header><b>${lnIkon("layers")} Pilih parameter</b>
      <label class="lnm-cari">${lnIkon("search")}<input type="search" id="lnm-cari" placeholder="Cari parameter" autocomplete="off"></label>
      <button type="button" class="lnm-tutup" title="Tutup">${lnIkon("close")}</button></header>
    <div class="lnm-isi">${LN_MENU.map((g) => `
      <div class="lnm-grup">
        <h3>${lnIkon(g.ikon)} ${g.judul}</h3>
        <div class="lnm-kisi">${g.isi.map((k) => k === "@panas" ? `
          <button type="button" class="lnm-item lnm-item--panas" id="lnm-panas" data-cari="titik panas hotspot api kebakaran firms">
            <span class="lnm-bulat" style="background:radial-gradient(circle,#fde047 0 18%,#f97316 19% 45%,#b91c1c 46%)">${lnIkon("whatshot")}</span>
            <span class="lnm-teks"><b>Titik Panas</b><small>Satelit, 48 jam</small></span>
            <span class="lnm-saklar" aria-hidden="true"></span>
          </button>` : `
          <button type="button" class="lnm-item" data-lapisan="${k}" data-cari="${(lnNamaLapisan(k) + " " + (PARAMETER[k]?.ringkas || "")).toLowerCase()}" title="${PARAMETER[k]?.ringkas || ""}">
            <span class="lnm-bulat" style="background:${LN_WARNA_LAPISAN[k] || "#334155"}">${lnIkon(PARAMETER[k]?.ikon || "layers")}</span>
            <span class="lnm-teks"><b>${lnNamaLapisan(k)}</b><small>${PARAMETER[k]?.satuan || ""}</small></span>
          </button>`).join("")}</div>
        ${g.catatan ? `<p class="lnm-catatan">${g.catatan}</p>` : ""}
      </div>`).join("")}
    </div>`;
  document.getElementById("ui").appendChild(panel);

  const buka = (ya) => {
    panel.hidden = !ya;
    tombol.classList.toggle("buka", ya);
    tombol.setAttribute("aria-expanded", String(ya));
    if (ya) { document.getElementById("lnw-panel")?.setAttribute("hidden", ""); document.getElementById("lnw-tombol")?.classList.remove("buka"); }
  };
  tombol.addEventListener("click", () => buka(panel.hidden));
  panel.querySelector(".lnm-tutup").addEventListener("click", () => buka(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") buka(false); });
  // Badge "Parameter : ..." di kiri atas ikut membuka menu.
  const badge = document.getElementById("par-badge");
  if (badge) { badge.style.cursor = "pointer"; badge.title = "Ganti parameter"; badge.addEventListener("click", () => buka(true)); }

  panel.querySelectorAll(".lnm-item[data-lapisan]").forEach((b) => b.addEventListener("click", () => {
    const asli = document.querySelector(`.layers .layer-btn[data-layer="${b.dataset.lapisan}"]`);
    if (!asli || asli.classList.contains("disabled")) return;
    asli.click();
    if (innerWidth <= 640) buka(false);
  }));
  panel.querySelector("#lnm-panas").addEventListener("click", () => lnSetelPanas(!lnPanasNyala));
  panel.querySelector("#lnm-cari").addEventListener("input", (e) => {
    const q = e.target.value.trim().toLowerCase();
    panel.querySelectorAll(".lnm-item").forEach((b) => b.hidden = q && !b.dataset.cari.includes(q));
    panel.querySelectorAll(".lnm-grup").forEach((g) => g.hidden = ![...g.querySelectorAll(".lnm-item")].some((b) => !b.hidden));
  });

  // Ikut keadaan tombol asli: menyala, atau redup karena belum ada data.
  const sinkron = () => {
    let aktif = null;
    for (const b of panel.querySelectorAll(".lnm-item[data-lapisan]")) {
      const asli = document.querySelector(`.layers .layer-btn[data-layer="${b.dataset.lapisan}"]`);
      const nyala = !!asli && asli.classList.contains("active");
      b.classList.toggle("aktif", nyala);
      b.classList.toggle("redup", !asli || asli.classList.contains("disabled"));
      if (nyala) aktif = b.dataset.lapisan;
    }
    const t = document.getElementById("lnm-aktif");
    if (t) t.textContent = aktif ? lnNamaLapisan(aktif) : "";
    lnLegendaMini(aktif);
  };
  new MutationObserver(sinkron).observe(document.querySelector(".layers"), { subtree: true, attributes: true, attributeFilter: ["class"] });
  sinkron();
}

/* ---------- LEGENDA MINI, kanan bawah ----------
   Satu bilah warna kecil untuk parameter yang sedang aktif. Warna dan batasnya
   dibaca langsung dari LEGENDS di app.js, jadi tetap sama dengan palet
   render.py (aturan 4). Label tiap sel adalah batas ATASNYA, sama seperti
   legenda lama. Klik kartunya untuk menyembunyikan angka, diingat di
   localStorage ln-legenda-lipat. */
function lnSatuanLegenda(head) {
  let sat = String(head || "");
  if (sat.includes(",")) sat = sat.split(",").slice(1).join(",").trim();
  if (sat === "KNOTS") sat = "knot";
  if (/^Indeks cuaca kebakaran/.test(head)) sat = "FFWI";
  return sat;
}
function lnLegendaMini(kunci) {
  let k = document.getElementById("lng");
  if (!k) {
    k = lnEl("div", "lng");
    k.id = "lng";
    k.setAttribute("role", "button");
    k.tabIndex = 0;
    k.title = "Klik untuk memperkecil atau memperbesar legenda";
    const balik = () => {
      k.classList.toggle("lng--lipat");
      localStorage.setItem("ln-legenda-lipat", k.classList.contains("lng--lipat") ? "1" : "0");
    };
    k.addEventListener("click", balik);
    k.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); balik(); } });
    if (localStorage.getItem("ln-legenda-lipat") === "1") k.classList.add("lng--lipat");
    document.getElementById("ui").appendChild(k);
  }
  const def = (typeof LEGENDS !== "undefined" && kunci) ? LEGENDS[kunci] : null;
  if (!def) { k.hidden = true; return; }
  k.hidden = false;
  const sel = def.cells.map(([label, warna]) => `<i style="background:${warna === "transparent" ? "rgba(255,255,255,.12)" : warna}"></i>`).join("");
  const angka = def.cells.map(([label]) => `<span>${label}</span>`).join("");
  k.innerHTML = `<div class="lng-kepala"><b>${lnNamaLapisan(kunci)}</b><small>${lnSatuanLegenda(def.head)}</small></div>
    <div class="lng-bilah">${sel}</div><div class="lng-angka">${angka}</div>`;
  k.style.setProperty("--n", def.cells.length);
}

/* ---------- TITIK PANAS, NASA FIRMS ---------- */
let lnPanas = null, lnPanasLapis = null, lnPanasNyala = false, lnPanasKotak = null;
const LN_PANAS_WARNA = { h: "#dc2626", n: "#f97316", l: "#facc15" };
const LN_PANAS_KATA = { h: "tinggi", n: "nominal", l: "rendah" };
const LN_SATELIT = { N: "VIIRS Suomi NPP", N20: "VIIRS NOAA-20", N21: "VIIRS NOAA-21", Terra: "MODIS Terra", Aqua: "MODIS Aqua", T: "MODIS Terra", A: "MODIS Aqua" };
async function lnAmbilPanas() {
  if (lnPanas) return lnPanas;
  const r = await fetch(LN_DATA + "titik_panas.json", { cache: "no-store" });
  if (!r.ok) throw new Error("HTTP " + r.status);
  lnPanas = await r.json();
  return lnPanas;
}
async function lnSetelPanas(nyala) {
  lnPanasNyala = nyala;
  localStorage.setItem("ln-panas", nyala ? "1" : "0");
  document.getElementById("lnm-panas")?.classList.toggle("aktif", nyala);
  if (lnPanasLapis) { map.removeLayer(lnPanasLapis); lnPanasLapis = null; }
  lnPanasKotak?.remove(); lnPanasKotak = null;
  if (!nyala) return;
  let d;
  try { d = await lnAmbilPanas(); } catch (e) {
    if (typeof toast === "function") toast("Data titik panas belum tersedia. Jalankan workflow Perbarui data.");
    lnPanasNyala = false;
    document.getElementById("lnm-panas")?.classList.remove("aktif");
    return;
  }
  const kanvas = L.canvas({ padding: 0.3 });
  const kini = Date.now();
  lnPanasLapis = L.layerGroup(d.titik.map(([lat, lon, frp, conf, sat, waktu, siang]) => {
    const jam = (kini - new Date(waktu).getTime()) / 3600000;
    const z = lnZona(lon), lok = lnLokal(waktu, z);
    return L.circleMarker([lat, lon], {
      renderer: kanvas, radius: Math.max(3, Math.min(9, 3 + Math.sqrt(frp) / 2)),
      color: "#1c0a00", weight: 0.8, fillColor: LN_PANAS_WARNA[conf] || "#f97316",
      fillOpacity: jam < 12 ? 0.95 : 0.6,
    }).bindPopup(`<b>Titik panas</b><br>${LN_SATELIT[sat] || sat}, keyakinan ${LN_PANAS_KATA[conf] || conf}<br>
      Daya radiasi api ${angka(frp, 1)} MW<br>${LN_HARI_PANJANG[lok.getUTCDay()]} ${lok.getUTCDate()} ${LN_BULAN[lok.getUTCMonth()]}, ${lnJam(lok)} ${z.nama}
      (${jam < 1 ? "kurang dari 1 jam" : angka(jam, 0) + " jam"} lalu, ${siang ? "siang" : "malam"})<br>
      <small>${lat.toFixed(3)}°, ${lon.toFixed(3)}°</small>`);
  }));
  lnPanasLapis.addTo(map);
  const n = { h: 0, n: 0, l: 0 };
  d.titik.forEach((t) => n[t[3]] = (n[t[3]] || 0) + 1);
  lnPanasKotak = lnEl("div", "lnh-kotak", `
    <b>${lnIkon("whatshot")} ${angka(d.titik.length, 0)} titik panas, 48 jam</b>
    <span><i style="background:${LN_PANAS_WARNA.h}"></i>Keyakinan tinggi ${n.h}</span>
    <span><i style="background:${LN_PANAS_WARNA.n}"></i>Nominal ${n.n}</span>
    <span><i style="background:${LN_PANAS_WARNA.l}"></i>Rendah ${n.l}</span>
    <small>NASA FIRMS · diperbarui ${sejak(d.generated_at)}. Titik panas bukan selalu kebakaran hutan, bisa juga api industri atau pembakaran lahan.</small>
    <button type="button" title="Sembunyikan titik panas">${lnIkon("close")}</button>`);
  lnPanasKotak.querySelector("button").onclick = () => lnSetelPanas(false);
  document.getElementById("ui").appendChild(lnPanasKotak);
  lnGambar();
}
/* Titik panas dalam radius km dari satu titik. */
function lnPanasDekat(lat, lon, km = 50) {
  if (!lnPanas) return null;
  const ada = lnPanas.titik.map((t) => ({ t, km: lnJarakKm(lat, lon, t[0], t[1]) })).filter((x) => x.km <= km);
  ada.sort((a, b) => a.km - b.km);
  return ada;
}

/* ---------- isi panel ---------- */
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

/* Ringkasan sumber yang sedang tampil, titik GPS atau kota terpilih. */
function lnRingkasAktif() {
  if (lnGps && lnGps.r) return lnGps.r;
  if (!lnTitik || lnTempatAktif == null) return null;
  return lnRingkasTempat(lnTitik, lnTempatAktif);
}

function lnHtmlPeringatan(daftar, zona) {
  if (!daftar.length) return `<div class="lnw-aman">${lnIkon("verified_user")}
    <span><b>Tidak ada peringatan dini</b> untuk 48 jam ke depan di titik ini.</span></div>`;
  return `<div class="lnw-banner lnw-banner--${daftar[0].tingkat}">
    <div class="lnw-banner-kepala">${lnIkon("notifications_active")} Peringatan dini · 48 jam ke depan</div>
    ${daftar.slice(0, 4).map((e) => `
      <details class="lnw-item">
        <summary><span class="lnw-chip lnw-chip--${e.tingkat}">${LN_TINGKAT[e.tingkat]}</span>
          ${lnIkon(e.ikon)}<b>${e.judul}</b><small>${lnRentangJam(e, zona)}</small></summary>
        <p>Puncak sekitar ${lnJam(lnLokal(e.puncakIso, zona))} ${zona.nama}, ${angka(e.puncak, e.satuan === "km" ? 1 : 0)} ${e.satuan}. ${e.saran}</p>
      </details>`).join("")}
    ${daftar.length > 4 ? `<small class="lnp-redup">dan ${daftar.length - 4} lainnya</small>` : ""}
  </div>`;
}

function lnHtmlTerbang(r, now) {
  const k = lnIndeksKini(r);
  const depan = r.langkah.slice(k, k + 12);
  const kat = now.terbang;
  if (!kat) return "";
  let bandara = "";
  if (lnTitik) {
    let dekat = null;
    for (const p of lnTitik.places) {
      if (!p[3]) continue;
      const km = lnJarakKm(r.lat, r.lon, p[1], p[2]);
      if (!dekat || km < dekat.km) dekat = { nama: p[0], icao: p[3], km };
    }
    if (dekat && dekat.km < 60) bandara = `<p class="lnp-redup">Bandara terdekat: ${dekat.nama.replace(/^Bandara /, "")} (${dekat.icao}), ${angka(dekat.km, 0)} km. <a href="penerbangan.html#${dekat.icao}">Briefing bandara</a></p>`;
  }
  return `<details class="lnp-detail lnp-terbang" ${localStorage.getItem("ln-terbang") === "1" ? "open" : ""}>
    <summary>${lnIkon("flight")} Kondisi penerbangan <span class="lnt-chip ${kat.kelas}">${kat.kode}</span></summary>
    <p class="lnt-kata">${kat.kata}.</p>
    <div class="lnt-kisi">
      <div><small>Jarak pandang</small><b>${now.v == null ? "—" : angka(now.v, 1) + " km"}</b></div>
      <div><small>Ketinggian dasar awan</small><b>${lnPlafonKata(now.ceil)}</b></div>
      <div><small>Angin</small><b>${angka(now.w, 0)} kt</b><small>dari ${lnArah(now.d)}</small></div>
      <div><small>Hembusan</small><b>${now.g == null ? "—" : angka(now.g, 0) + " kt"}</b></div>
    </div>
    <div class="lnt-strip" title="Kategori penerbangan per jam">${depan.map((l) => l.terbang ? `<span class="${l.terbang.kelas}" title="${lnJam(l.lok)} ${r.zona.nama}: ${l.terbang.kode}"><i>${l.terbang.kode}</i><small>${lnJam(l.lok).slice(0, 2)}</small></span>` : "").join("")}</div>
    ${bandara}
    <p class="lnp-redup">VFR baik · MVFR marginal · IFR buruk · LIFR sangat buruk. Turunan dari jarak pandang dan ketinggian dasar awan GFS, bukan METAR atau TAF resmi.</p>
  </details>`;
}

function lnHtmlUdara(r, now) {
  const u = now.udara || {};
  if (!LN_UDARA.some((v) => u[v] != null)) return "";
  const sub = ["pm25", "pm10", "so2", "co", "no2", "o3"].map((v) => ({ v, i: lnIspu(v, u[v]) })).filter((x) => x.i);
  const utama = sub.reduce((a, b) => (b.i.indeks > (a ? a.i.indeks : -1) ? b : a), null);
  const isi = LN_UDARA.filter((v) => u[v] != null).map((v) => {
    const i = lnIspu(v, u[v]);
    const desimal = v === "hcho" ? 1 : v === "co" || v === "co2" ? 0 : 1;
    return `<div><small>${LN_UDARA_NAMA[v]}</small><b>${i ? `<i style="background:${i.warna}"></i>` : ""}${angka(u[v], desimal)}</b><small>${v === "co2" ? "ppm" : "\u00b5g/m\u00b3"}</small></div>`;
  }).join("");
  return `<details class="lnp-detail lnp-udara" ${localStorage.getItem("ln-udara") === "0" ? "" : "open"}>
    <summary>${lnIkon("air")} Kualitas udara ${utama ? `<span class="lnu-chip" style="background:${utama.i.warna}">ISPU ${utama.i.indeks} · ${utama.i.kata}</span>` : ""}</summary>
    ${utama ? `<p class="lnt-kata">${utama.i.saran} <span class="lnp-redup">Penentu: ${LN_UDARA_NAMA[utama.v]}.</span></p>` : ""}
    <div class="lnu-kisi">${isi}</div>
    <p class="lnp-redup">Prakiraan CAMS (Copernicus/ECMWF) lewat Open-Meteo, jam yang sama dengan peta. ISPU dihitung dari konsentrasi sesaat, ISPU resmi KLHK memakai rata rata 24 jam. VOC diwakili formaldehida (HCHO).</p>
  </details>`;
}

function lnHtmlApi(r, now) {
  const f = lnKategoriFfwi(now.ffwi);
  const dekat = lnPanasDekat(r.lat, r.lon, 50);
  if (!f && !dekat) return "";
  let teks = "";
  if (dekat) {
    teks = dekat.length
      ? `<p><b>${dekat.length}</b> titik panas satelit dalam 50 km selama 48 jam terakhir, terdekat ${angka(dekat[0].km, 0)} km (${LN_PANAS_KATA[dekat[0].t[3]] || ""}).</p>`
      : `<p>Tidak ada titik panas satelit dalam 50 km selama 48 jam terakhir.</p>`;
  } else {
    teks = `<p class="lnp-redup">Nyalakan <b>Titik Panas</b> di menu parameter untuk melihat api yang terdeteksi satelit di sekitar sini.</p>`;
  }
  return `<details class="lnp-detail lnp-api" ${localStorage.getItem("ln-api") === "1" || (dekat && dekat.length) ? "open" : ""}>
    <summary>${lnIkon("local_fire_department")} Kebakaran ${f ? `<span class="lnu-chip" style="background:${f.warna};color:${f.tingkat === 1 ? "#1a1400" : "#fff"}">Cuaca ${f.kata}</span>` : ""}</summary>
    ${f ? `<p>Indeks cuaca kebakaran Fosberg <b>${angka(now.ffwi, 0)}</b> dari 100: potensi api menyala dan menjalar dari cuaca saat ini <b>${f.kata.toLowerCase()}</b>.</p>` : ""}
    ${teks}
  </details>`;
}

function lnGambar() {
  const isi = document.getElementById("lnp-isi");
  const r = lnRingkasAktif();
  if (!isi || !r) return;
  const z = r.zona.nama;
  const now = r.langkah[lnIndeksKini(r)];
  if (lnHariAktif >= r.hari.length) lnHariAktif = 0;
  const hariPilih = r.hari[lnHariAktif];
  const gps = !!(lnGps && lnGps.r);
  const nm = gps ? "Lokasi saya" : r.nama.replace(/^(Kabupaten|Kota|Bandara) /, "");
  const jenis = gps ? `GPS ± ${angka(lnGps.akurasi, 0)} m` : r.icao ? "Bandara " + r.icao : r.nama.startsWith("Kota") ? "Kota" : "Kabupaten";
  const sub = gps && lnGps.dekat ? `<div class="lnp-dekat">${lnIkon("near_me")} ${angka(lnGps.dekat.km, 1)} km dari ${lnGps.dekat.nama.replace(/^(Kabupaten|Kota) /, "")}</div>` : "";

  const kolomHari = r.hari.map((h, k) => `
    <button type="button" class="lnp-hari${k === lnHariAktif ? " aktif" : ""}${h.lengkap ? "" : " sebagian"}" data-hari="${k}"
      title="${LN_HARI_PANJANG[h.lok.getUTCDay()]}: ${h.kondisi.kata}, hujan ${angka(h.hujan, 0)} mm${h.lengkap ? "" : " (data sebagian hari)"}">
      <span class="lnp-hari-nama">${k === 0 ? "Hari ini" : LN_HARI[h.lok.getUTCDay()]}</span>
      ${lnIkon(h.kondisi.ikon, "lnp-hari-ikon " + h.kondisi.kelas)}
      <span class="lnp-hari-suhu"><b>${angka(h.max, 0)}°</b> ${angka(h.min, 0)}°</span>
      ${lnTetes(h.kategori.tingkat)}
      <span class="lnp-hari-mm">${h.hujan >= 0.5 ? angka(h.hujan, 0) + " mm" : "&nbsp;"}</span>
    </button>`).join("");

  const kiniMs = Date.now();
  const tabel = hariPilih.langkah.map((l) => {
    const mulai = new Date(l.iso).getTime();
    const sekarang = kiniMs >= mulai && kiniMs < mulai + l.dt * 3600000;
    return `
    <button type="button" class="lnp-jam${l.malam ? " malam" : ""}${sekarang ? " kini" : ""}" data-iso="${l.iso}" title="Tampilkan ${lnJam(l.lok)} ${z} di peta">
      <span class="lnp-j">${lnJam(l.lok).slice(0, 2)}</span>
      ${lnIkon(l.kondisi.ikon, "lnp-j-ikon " + l.kondisi.kelas)}
      <span class="lnp-j-t">${angka(l.t, 0)}°</span>
      <span class="lnp-j-r${l.r >= 1 ? " basah" : ""}">${l.r == null ? "—" : angka(l.r, 1)}</span>
      <span class="lnp-j-w"><i style="transform:rotate(${(l.d ?? 0) + 180}deg)">${lnIkon("navigation")}</i>${angka(l.w, 0)}</span>
      <span class="lnp-j-h">${angka(l.h, 0)}%</span>
      <span class="lnp-j-c">${angka(l.c, 0)}%</span>
    </button>`;
  }).join("");
  const perJam = hariPilih.langkah.every((l) => l.dt <= 1);

  isi.innerHTML = `
    <header class="lnp-kepala">
      <div>
        <div class="lnp-jenis">${jenis} · ${r.lat.toFixed(3)}°, ${r.lon.toFixed(3)}° · ${z}</div>
        <h2 class="lnp-nama">${nm}</h2>
        ${sub}
      </div>
      ${gps ? `<button type="button" class="lnp-simpan" id="lnp-tutup-gps" title="Kembali ke kota">${lnIkon("close")}</button>`
            : `<button type="button" class="lnp-simpan" id="lnp-simpan" title="Jadikan kota bawaan">${lnIkon(localStorage.getItem(LN_KOTA_KUNCI) === r.nama ? "bookmark_added" : "bookmark_add")}</button>`}
    </header>

    <div class="lnp-kini">
      <div class="lnp-kini-suhu">${angka(now.t, 0)}<sup>°C</sup></div>
      <div class="lnp-kini-ket">
        <div class="lnp-kini-kondisi">${lnIkon(now.kondisi.ikon, now.kondisi.kelas)} ${now.kondisi.kata}</div>
        <div>Terasa <b>${angka(now.terasa, 0)}°</b> · Lembap <b>${angka(now.h, 0)}%</b> · Hujan <b>${angka(now.r, 1)} mm/j</b></div>
        <div>Angin <b>${angka(now.w, 0)} kt</b> dari ${lnArah(now.d)} · ${lnAnginKata(now.w).toLowerCase()}</div>
        <div class="lnp-redup">Prakiraan pukul ${lnJam(now.lok)} ${z}, ${LN_HARI_PANJANG[now.lok.getUTCDay()]} ${now.lok.getUTCDate()} ${LN_BULAN[now.lok.getUTCMonth()]}</div>
      </div>
    </div>

    ${lnHtmlPeringatan(lnPeringatanDini(r), r.zona)}

    <div class="lnp-harian" role="tablist">${kolomHari}</div>

    <div class="lnp-ringkas">
      <div class="lnp-ringkas-judul">${lnHariAktif === 0 ? "Hari ini" : LN_HARI_PANJANG[hariPilih.lok.getUTCDay()] + " " + hariPilih.lok.getUTCDate() + " " + LN_BULAN[hariPilih.lok.getUTCMonth()]}
        <span class="lnp-label lnp-label--${hariPilih.kategori.tingkat}">${hariPilih.kategori.kata}</span></div>
      <p>${lnKalimatHari(hariPilih, r.zona)}</p>
    </div>

    <details class="lnp-detail" ${localStorage.getItem("ln-detail") === "0" ? "" : "open"}>
      <summary>${lnIkon("schedule")} ${perJam ? "Per jam" : "Per 3 jam"}, waktu ${z} <span class="lnp-redup">· klik untuk lihat di peta</span></summary>
      <div class="lnp-tabel">
        <div class="lnp-jam lnp-jam--kepala" aria-hidden="true">
          <span>Jam</span><span>&nbsp;</span><span>Suhu</span><span>mm/j</span><span>kt</span><span>RH</span><span>Awan</span>
        </div>
        ${tabel}
      </div>
    </details>

    ${lnHtmlUdara(r, now)}

    ${lnHtmlApi(r, now)}

    ${lnHtmlTerbang(r, now)}

    <details class="lnp-detail lnp-baca">
      <summary>${lnIkon("help")} Cara membaca angka ini</summary>
      <dl>
        <dt>Hujan per jam (BMKG)</dt>
        <dd>Gerimis &lt;1 · ringan 1–5 · sedang 5–10 · lebat 10–20 · sangat lebat &gt;20 mm/jam.</dd>
        <dt>Hujan sehari (BMKG)</dt>
        <dd>Ringan 0,5–20 · sedang 20–50 · lebat 50–100 · sangat lebat 100–150 · ekstrem &gt;150 mm. Jumlah tetes biru di kolom hari mengikuti tingkat ini.</dd>
        <dt>Peringatan dini</dt>
        <dd>Waspada, Siaga, Awas, dari ambang hujan per jam (10/20/50 mm), hujan sehari (50/100/150 mm), angin atau hembusan (25/34/48 knot), badai petir (CAPE dan hujan), panas (indeks panas 41/46/54 °C), siklon (tekanan ≤1000 hPa dengan angin ≥34 knot), dan jarak pandang (&lt;1 km). Ini ambang umum, bukan peringatan resmi.</dd>
        <dt>Terasa</dt>
        <dd>Indeks panas: suhu udara ditambah efek kelembapan. Di atas 41 °C tubuh mulai sulit mendinginkan diri.</dd>
        <dt>Angin</dt>
        <dd>Dalam knot (1 kt ≈ 1,85 km/jam), arah adalah asal datangnya angin. Panah menunjuk ke mana angin bertiup.</dd>
        <dt>Kualitas udara (ISPU)</dt>
        <dd>Baik 0–50 · Sedang 51–100 · Tidak sehat 101–200 · Sangat tidak sehat 201–300 · Berbahaya &gt;300, mengikuti PermenLHK 14/2020. Angka di panel dari konsentrasi per jam, jadi perkiraan, bukan ISPU resmi.</dd>
        <dt>Cuaca kebakaran (FFWI)</dt>
        <dd>Indeks Fosberg 0–100 dari suhu, kelembapan, dan angin: rendah &lt;15 · sedang 15–30 · tinggi 30–50 · sangat tinggi 50–70 · ekstrem &gt;70. Ini potensi dari cuaca, bukan api yang sedang terjadi.</dd>
        <dt>Lokasi GPS</dt>
        <dd>Angka diambil dari sel kisi 0,25° (±28 km) yang memuat posisimu, jadi mewakili daerah sekitar, bukan titik persis.</dd>
        <dt>Batasnya</dt>
        <dd>GFS adalah model global. Hujan lokal yang singkat bisa terlewat, dan suhunya cenderung lebih rendah dari termometer di kota. Untuk peringatan resmi selalu rujuk BMKG (bmkg.go.id).</dd>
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
  // Gulir tabel per jam ke jam sekarang.
  const kini = isi.querySelector(".lnp-jam.kini");
  if (kini) kini.parentElement.scrollLeft = kini.offsetLeft - 60;
  isi.querySelector(".lnp-detail")?.addEventListener("toggle", (e) => localStorage.setItem("ln-detail", e.target.open ? "1" : "0"));
  isi.querySelector(".lnp-udara")?.addEventListener("toggle", (e) => localStorage.setItem("ln-udara", e.target.open ? "1" : "0"));
  isi.querySelector(".lnp-api")?.addEventListener("toggle", (e) => localStorage.setItem("ln-api", e.target.open ? "1" : "0"));
  isi.querySelector(".lnp-terbang")?.addEventListener("toggle", (e) => localStorage.setItem("ln-terbang", e.target.open ? "1" : "0"));
  document.getElementById("lnp-simpan")?.addEventListener("click", () => {
    localStorage.setItem(LN_KOTA_KUNCI, r.nama);
    lnGambar();
  });
  document.getElementById("lnp-tutup-gps")?.addEventListener("click", () => {
    lnHapusGps();
    const simpan = localStorage.getItem(LN_KOTA_KUNCI) || LN_KOTA_BAWAAN;
    lnBukaKota(simpan);
  });
}

/* ===================== LOKASI GPS ===================== */
function lnHapusGps() {
  lnGps = null;
  if (lnPenandaGps) { map.removeLayer(lnPenandaGps); lnPenandaGps = null; }
  if (lnLingkarGps) { map.removeLayer(lnLingkarGps); lnLingkarGps = null; }
  document.getElementById("lnp-gps")?.classList.remove("aktif");
}

function lnKotaTerdekat(lat, lon) {
  let dekat = null;
  lnTitik.places.forEach((p, k) => {
    if (p[3]) return;     // bandara dilewati, yang dicari nama daerah
    const km = lnJarakKm(lat, lon, p[1], p[2]);
    if (!dekat || km < dekat.km) dekat = { nama: p[0], km, k };
  });
  return dekat;
}

/* minta = true kalau dari tombol, boleh memunculkan izin lokasi browser. */
function lnCariLokasi(minta) {
  const tombol = document.getElementById("lnp-gps");
  if (!("geolocation" in navigator)) { if (minta) toast("Browser ini tidak mendukung GPS"); return; }
  if (!lnTitik) return;
  tombol?.classList.add("muat");
  navigator.geolocation.getCurrentPosition(async (pos) => {
    const { latitude: lat, longitude: lon, accuracy } = pos.coords;
    localStorage.setItem("ln-gps", "1");
    localStorage.setItem("ln-gps-terakhir", JSON.stringify({ lat, lon, waktu: Date.now() }));
    const dekat = lnKotaTerdekat(lat, lon);
    try {
      const sel = await lnAmbilSel(lat, lon);
      lnGps = { lat, lon, akurasi: accuracy, dekat,
                r: lnRingkasDeret("Lokasi saya", lat, lon, sel.times, (v) => sel.seri[v]) };
    } catch (e) {
      // Di luar kotak Indonesia atau server tanpa Range: pakai kota terdekat.
      lnGps = null;
      if (dekat) { lnBukaKota(dekat.nama); toast("Memakai data " + dekat.nama + ", titik GPS di luar jangkauan data"); }
      tombol?.classList.remove("muat");
      return;
    }
    lnHariAktif = 0;
    if (lnPenandaGps) map.removeLayer(lnPenandaGps);
    if (lnLingkarGps) map.removeLayer(lnLingkarGps);
    lnLingkarGps = L.circle([lat, lon], { radius: Math.max(accuracy, 50), color: "#3b82f6", weight: 1, fillOpacity: 0.12, interactive: false }).addTo(map);
    lnPenandaGps = L.circleMarker([lat, lon], { radius: 8, weight: 3, color: "#ffffff", fillColor: "#2563eb", fillOpacity: 1 })
      .addTo(map).bindTooltip("Lokasi saya", { permanent: true, direction: "top", offset: [0, -10], className: "ln-tip-tempat" });
    if (typeof lnPenandaCari !== "undefined" && lnPenandaCari) { map.removeLayer(lnPenandaCari); }
    if (minta) map.setView([lat, lon], 9, { animate: true });
    tombol?.classList.remove("muat");
    tombol?.classList.add("aktif");
    lnGambar();
    lnCekAlarm();
  }, (err) => {
    tombol?.classList.remove("muat");
    if (!minta) return;
    toast(err.code === 1 ? "Izin lokasi ditolak. Izinkan lokasi di pengaturan browser" : "Lokasi tidak bisa didapat, coba lagi");
  }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 300000 });
}

/* ===================== PERINGATAN DINI SELURUH INDONESIA ===================== */
let lnSemuaPeringatan = null, lnLapisPeringatan = null, lnSaringan = 0;
function lnHitungSemua() {
  if (lnSemuaPeringatan || !lnTitik) return lnSemuaPeringatan;
  lnSemuaPeringatan = [];
  lnTitik.places.forEach((p, i) => {
    // Bandara dilewati: 226 bandara menumpuk dengan kota di sekitarnya.
    // Bahaya per bandara ada di halaman Penerbangan.
    if (p[3]) return;
    const r = lnRingkasTempat(lnTitik, i);
    const ev = lnPeringatanDini(r);
    if (ev.length) lnSemuaPeringatan.push({ i, nama: p[0], lat: p[1], lon: p[2], icao: p[3], zona: r.zona, ev, puncak: ev[0].tingkat });
  });
  lnSemuaPeringatan.sort((a, b) => b.puncak - a.puncak || a.ev[0].mulaiMs - b.ev[0].mulaiMs);
  return lnSemuaPeringatan;
}

function lnBangunLonceng() {
  const alat = document.querySelector(".alat");
  if (!alat || document.getElementById("lnw-tombol")) return;
  const t = lnEl("button", "lnw-tombol", lnIkon("notifications") + '<span class="lnw-hitung" hidden></span><span class="lnw-label">Peringatan dini</span>');
  t.id = "lnw-tombol";
  t.type = "button";
  t.title = "Peringatan dini 48 jam ke depan";
  alat.appendChild(t);
  const panel = lnEl("section", "lnw-panel");
  panel.id = "lnw-panel";
  panel.hidden = true;
  document.getElementById("ui").appendChild(panel);
  t.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    t.classList.toggle("buka", !panel.hidden);
    if (!panel.hidden) {
      lnGambarLonceng();
      document.getElementById("lnm-panel")?.setAttribute("hidden", "");
      document.getElementById("lnm-tombol")?.classList.remove("buka");
    }
  });
}

function lnGambarLonceng() {
  const panel = document.getElementById("lnw-panel");
  const semua = lnHitungSemua();
  if (!panel || !semua) return;
  const jumlah = [0, 1, 2, 3].map((t) => semua.filter((x) => x.puncak === t).length);
  const tampil = semua.filter((x) => !lnSaringan || x.puncak === lnSaringan).slice(0, 150);
  const alarm = localStorage.getItem("ln-alarm") === "1";
  panel.innerHTML = `
    <header><b>${lnIkon("notifications_active")} Peringatan dini</b><small>48 jam ke depan · ${semua.length} lokasi</small>
      <button type="button" class="lnw-tutup" title="Tutup">${lnIkon("close")}</button></header>
    <div class="lnw-saring">
      <button type="button" data-t="0" class="${lnSaringan === 0 ? "aktif" : ""}">Semua</button>
      <button type="button" data-t="3" class="lnw-chip--3 ${lnSaringan === 3 ? "aktif" : ""}">Awas ${jumlah[3]}</button>
      <button type="button" data-t="2" class="lnw-chip--2 ${lnSaringan === 2 ? "aktif" : ""}">Siaga ${jumlah[2]}</button>
      <button type="button" data-t="1" class="lnw-chip--1 ${lnSaringan === 1 ? "aktif" : ""}">Waspada ${jumlah[1]}</button>
    </div>
    <label class="lnw-alarm" title="Bunyi dan notifikasi bila ada Siaga atau Awas di lokasimu dalam 12 jam. Bekerja selama situs ini terbuka.">
      ${lnIkon(alarm ? "alarm_on" : "alarm")}<span>Alarm untuk lokasiku</span>
      <input type="checkbox" role="switch" id="lnw-alarm" ${alarm ? "checked" : ""}/></label>
    <div class="lnw-gulir">
    <ol class="lnw-daftar">${tampil.map((x) => `
      <li><button type="button" data-i="${x.i}">
        <span class="lnw-chip lnw-chip--${x.puncak}">${LN_TINGKAT[x.puncak]}</span>
        <span class="lnw-isi"><b>${x.nama.replace(/^(Kabupaten|Kota) /, "")}${x.icao ? " · " + x.icao : ""}</b>
          <small>${x.ev.slice(0, 2).map((e) => `${lnIkon(e.ikon)}${e.judul}, ${lnRentangJam(e, x.zona)}`).join("<br>")}</small></span>
      </button></li>`).join("") || '<li class="lnp-redup" style="padding:12px">Tidak ada peringatan.</li>'}</ol>
    <p class="lnw-catatan">Dihitung dari prakiraan GFS dengan ambang umum, bukan peringatan resmi. Untuk keputusan keselamatan selalu ikuti BMKG dan BPBD setempat.</p>
    </div>`;
  panel.querySelector(".lnw-tutup").onclick = () => { panel.hidden = true; document.getElementById("lnw-tombol")?.classList.remove("buka"); };
  panel.querySelectorAll(".lnw-saring button").forEach((b) => b.onclick = () => { lnSaringan = +b.dataset.t; lnGambarLonceng(); });
  panel.querySelectorAll(".lnw-daftar button").forEach((b) => b.onclick = () => {
    const p = lnTitik.places[+b.dataset.i];
    lnHapusGps();
    pickPlace(p[1], p[2], p[0]);
    if (innerWidth <= 640) panel.hidden = true;
  });
  panel.querySelector("#lnw-alarm").onchange = (e) => lnSetelAlarm(e.target.checked);
}

/* Penanda berdenyut di peta untuk lokasi Siaga dan Awas dalam 24 jam. */
function lnPasangPenandaPeringatan() {
  const semua = lnHitungSemua();
  const t = document.getElementById("lnw-tombol");
  if (!semua) return;
  const besar = semua.filter((x) => x.puncak >= 2);
  const hitung = t?.querySelector(".lnw-hitung");
  if (hitung) { hitung.hidden = !semua.length; hitung.textContent = semua.length > 99 ? "99+" : semua.length; }
  t?.classList.toggle("bahaya", besar.length > 0);
  if (lnLapisPeringatan) map.removeLayer(lnLapisPeringatan);
  const batas = Date.now() + 24 * 3600000;
  lnLapisPeringatan = L.layerGroup(besar.filter((x) => x.ev.some((e) => e.tingkat >= 2 && e.mulaiMs < batas)).map((x) =>
    L.marker([x.lat, x.lon], {
      icon: L.divIcon({ className: "lnw-denyut lnw-denyut--" + x.puncak, iconSize: [18, 18], html: "<i></i>" }),
      title: `${LN_TINGKAT[x.puncak]}: ${x.nama}, ${x.ev[0].judul}`,
    }).on("click", () => { lnHapusGps(); pickPlace(x.lat, x.lon, x.nama, { tanpaZoom: true }); })
  )).addTo(map);
}

/* ===================== ALARM =====================
   Situs statis tidak bisa mengirim notifikasi saat tertutup, itu butuh
   server push. Jadi alarm ini memeriksa lokasimu tiap 10 menit SELAMA situs
   terbuka, lalu berbunyi dan memunculkan notifikasi browser. Kejadian yang
   sama tidak dibunyikan dua kali. */
let _lnAudio = null;
function lnBunyi() {
  try {
    _lnAudio = _lnAudio || new (window.AudioContext || window.webkitAudioContext)();
    const a = _lnAudio, t0 = a.currentTime;
    for (let k = 0; k < 3; k++) {
      const o = a.createOscillator(), g = a.createGain();
      o.type = "sine"; o.frequency.value = k % 2 ? 660 : 880;
      g.gain.setValueAtTime(0.0001, t0 + k * 0.35);
      g.gain.exponentialRampToValueAtTime(0.3, t0 + k * 0.35 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + k * 0.35 + 0.3);
      o.connect(g).connect(a.destination);
      o.start(t0 + k * 0.35); o.stop(t0 + k * 0.35 + 0.32);
    }
  } catch {}
}
async function lnSetelAlarm(nyala) {
  localStorage.setItem("ln-alarm", nyala ? "1" : "0");
  if (nyala) {
    lnBunyi();   // juga membuka kunci suara browser, sebab dipicu klik
    if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission();
    toast("Alarm menyala untuk " + (lnGps ? "lokasi GPS-mu" : (localStorage.getItem(LN_KOTA_KUNCI) || LN_KOTA_BAWAAN)));
    lnCekAlarm(true);
  }
  lnGambarLonceng();
}
function lnCekAlarm(uji = false) {
  if (localStorage.getItem("ln-alarm") !== "1" || !lnTitik) return;
  let r = null;
  if (lnGps && lnGps.r) r = lnGps.r;
  else {
    const nama = localStorage.getItem(LN_KOTA_KUNCI) || LN_KOTA_BAWAAN;
    const i = lnTitik.places.findIndex((p) => p[0] === nama);
    if (i >= 0) r = lnRingkasTempat(lnTitik, i);
  }
  if (!r) return;
  const batas = Date.now() + 12 * 3600000;
  const ev = lnPeringatanDini(r, 12).filter((e) => e.tingkat >= 2 && e.mulaiMs < batas);
  let sudah = {};
  try { sudah = JSON.parse(localStorage.getItem("ln-alarm-sudah") || "{}"); } catch {}
  const baru = ev.filter((e) => !sudah[e.jenis + e.mulaiIso]);
  if (!baru.length) { if (uji) toast("Alarm aktif. Saat ini tidak ada Siaga atau Awas di lokasimu dalam 12 jam"); return; }
  baru.forEach((e) => { sudah[e.jenis + e.mulaiIso] = Date.now(); });
  localStorage.setItem("ln-alarm-sudah", JSON.stringify(sudah));
  const e = baru[0];
  const tempat = lnGps ? "lokasimu" : r.nama.replace(/^(Kabupaten|Kota) /, "");
  const pesan = `${LN_TINGKAT[e.tingkat]}: ${e.judul} di ${tempat}, ${lnRentangJam(e, r.zona)}`;
  lnBunyi();
  if ("Notification" in window && Notification.permission === "granted") {
    try { new Notification("Peringatan dini · " + SITUS.nama, { body: pesan + "\n" + e.saran, icon: "img/logo-192.png", tag: e.jenis + e.mulaiIso }); } catch {}
  }
  lnTampilAlarm(pesan, e);
}
function lnTampilAlarm(pesan, e) {
  document.getElementById("lnw-alarm-kotak")?.remove();
  const k = lnEl("div", "lnw-alarm-kotak lnw-banner--" + e.tingkat, `
    ${lnIkon("crisis_alert")}<div><b>${pesan}</b><p>${e.saran}</p></div>
    <button type="button" title="Tutup">${lnIkon("close")}</button>`);
  k.id = "lnw-alarm-kotak";
  k.setAttribute("role", "alert");
  k.querySelector("button").onclick = () => k.remove();
  document.getElementById("ui").appendChild(k);
}

/* Dipanggil pickPlace di app.js setiap kali sebuah kota dipilih. */
function lnBukaKota(nama) {
  if (!lnTitik) return;
  const i = lnTitik.places.findIndex((p) => p[0] === nama);
  if (i < 0) return;
  lnHapusGps();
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
  lnBangunLonceng();
  lnBangunMenu();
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
  // GPS otomatis kalau dulu sudah diizinkan, tanpa memunculkan izin lagi.
  if (localStorage.getItem("ln-gps") === "1" && navigator.permissions) {
    navigator.permissions.query({ name: "geolocation" }).then((s) => { if (s.state === "granted") lnCariLokasi(false); }).catch(() => {});
  }
  lnPasangPenandaPeringatan();
  lnCekAlarm();
  if (localStorage.getItem("ln-panas") === "1") lnSetelPanas(true);
  // Jam "sekarang" bergeser, gambar ulang dan periksa alarm tiap 10 menit.
  setInterval(() => { lnSemuaPeringatan = null; lnGambar(); lnPasangPenandaPeringatan(); lnCekAlarm(); }, 600000);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", lnMulaiPrakiraan);
else lnMulaiPrakiraan();
