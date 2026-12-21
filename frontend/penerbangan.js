/* =====================================================================
   PENERBANGAN, METEOROLOGI TERAPAN
   Halaman penerbangan.html. Sumbernya sama dengan panel kota:
   - titik.json, deret per jam 25 bandara (tempat yang membawa kode ICAO),
     diringkas lnRingkasTempat() di situs.js;
   - data/bandara.json, nama dan arah landasan (kunci "landas");
   - kisi_titik.bin lewat lnAmbilSel(), untuk titik titik di sepanjang rute.
   Semua nama global berawalan lnb/LNB_ supaya tidak bentrok dengan situs.js.
   Ini turunan model, BUKAN METAR/TAF/SIGMET resmi.
   ===================================================================== */
const LNB_URUT = { VFR: 0, MVFR: 1, IFR: 2, LIFR: 3 };
const LNB_WARNA = { VFR: "#16a34a", MVFR: "#2563eb", IFR: "#dc2626", LIFR: "#c026d3" };
const LNB_GESER = [0, 3, 6, 12, 24];
let lnbTitik = null, lnbDaftar = [], lnbGeser = 0, lnbPilihan = null;
let lnbPeta = null, lnbPenanda = {}, lnbPetaRute = null, lnbLapisRute = null;
const $b = (id) => document.getElementById(id);
const lnbIkon = (n, k = "") => `<span class="material-symbols-outlined ${k}">${n}</span>`;

/* ---------- hitungan dasar ---------- */
/* Titik embun, rumus Magnus. */
function lnbEmbun(t, rh) {
  if (t == null || rh == null || rh <= 0) return null;
  const a = 17.62, b = 243.12, al = Math.log(rh / 100) + a * t / (b + t);
  return b * al / (a - al);
}
/* "07L/25R" jadi dua ujung landasan dengan arahnya dalam derajat. */
function lnbUjung(landas) {
  return (landas || []).flatMap((s) => s.split("/").map((u) => ({ nama: u, arah: (parseInt(u, 10) % 36 || 36) * 10, pasangan: s })));
}
/* Komponen angin terhadap satu arah landasan. Arah angin = asal datangnya.
   depan > 0 angin depan (headwind), < 0 angin belakang (tailwind).
   silang > 0 dari kanan, < 0 dari kiri. */
function lnbKomponen(arahAngin, laju, arahLandas) {
  if (arahAngin == null || laju == null) return null;
  const s = (arahAngin - arahLandas) * Math.PI / 180;
  return { depan: laju * Math.cos(s), silang: laju * Math.sin(s) };
}
/* Ujung landasan dengan angin depan terbesar, plus komponen hembusannya. */
function lnbLandasTerbaik(l, landas) {
  const ujung = lnbUjung(landas);
  if (!ujung.length || l.w == null) return null;
  const semua = ujung.map((u) => {
    const k = lnbKomponen(l.d, l.w, u.arah), kg = l.g != null ? lnbKomponen(l.d, Math.max(l.g, l.w), u.arah) : null;
    return { ...u, ...k, silangG: kg ? kg.silang : k.silang };
  });
  semua.sort((a, b) => b.depan - a.depan);
  return { terbaik: semua[0], semua };
}
/* Cuaca kini gaya METAR dari laju hujan, CAPE, dan jarak pandang. */
function lnbCuacaKode(l) {
  const r = l.r ?? 0, ts = l.cape != null && l.cape >= 1500 && r >= 2;
  let rain = r < 0.1 ? "" : r < 2.5 ? "-RA" : r < 7.6 ? "RA" : "+RA";
  if (ts) rain = (r >= 7.6 ? "+" : r < 2.5 ? "-" : "") + "TSRA";
  if (!rain && l.v != null && l.v < 1) return { kode: "FG", ts };
  if (!rain && l.v != null && l.v <= 5) return { kode: "BR", ts };
  return { kode: rain, ts };
}
function lnbAwanKode(l, ts) {
  const cb = ts ? "CB" : "";
  if (l.ceil != null && l.ceil < 30000) {
    const tinggi = String(Math.max(1, Math.round(l.ceil / 100))).padStart(3, "0");
    return ((l.c ?? 100) >= 87.5 ? "OVC" : "BKN") + tinggi + cb;
  }
  if (l.c == null || l.c < 25) return ts ? "FEW///CB" : "NSC";
  return (l.c < 50 ? "FEW" : "SCT") + "///" + cb;
}
/* Ringkasan gaya METAR. Bukan METAR resmi, dan halaman menyebutnya. */
function lnbMetar(icao, l) {
  const d = new Date(l.iso);
  const waktu = String(d.getUTCDate()).padStart(2, "0") + String(d.getUTCHours()).padStart(2, "0") + "00Z";
  let angin = "/////KT";
  if (l.w != null) {
    const w = Math.round(l.w);
    if (w < 1) angin = "00000KT";
    else {
      const arah = String((Math.round((l.d ?? 0) / 10) * 10) % 360 || 360).padStart(3, "0");
      const g = l.g != null && l.g >= l.w + 10 ? "G" + String(Math.round(l.g)).padStart(2, "0") : "";
      angin = arah + String(w).padStart(2, "0") + g + "KT";
    }
  }
  const cw = lnbCuacaKode(l);
  const vis = l.v == null ? "////" : l.v >= 10 ? "9999" : String(Math.round(l.v * 10) * 100).padStart(4, "0");
  const awan = lnbAwanKode(l, cw.ts);
  const cavok = vis === "9999" && !cw.kode && !cw.ts && (l.ceil == null || l.ceil >= 5000);
  const td = lnbEmbun(l.t, l.h);
  const suhu = (x) => x == null ? "//" : (x < 0 ? "M" : "") + String(Math.abs(Math.round(x))).padStart(2, "0");
  const qnh = l.p == null ? "Q////" : "Q" + String(Math.round(l.p)).padStart(4, "0");
  const bag = [icao, waktu, angin, ...(cavok ? ["CAVOK"] : [vis, cw.kode, awan].filter(Boolean)), suhu(l.t) + "/" + suhu(td), qnh];
  return bag.join(" ");
}

const lnbTgl = (d) => `${LN_HARI[d.getUTCDay()]} ${d.getUTCDate()} ${LN_BULAN[d.getUTCMonth()]}`;

/* Langkah yang paling dekat dengan sekarang + geser jam. */
function lnbIndeks(r, jam) {
  const target = Date.now() + jam * 3600000;
  let terbaik = 0;
  r.langkah.forEach((l, k) => {
    if (Math.abs(new Date(l.iso) - target) < Math.abs(new Date(r.langkah[terbaik].iso) - target)) terbaik = k;
  });
  return terbaik;
}

/* Kejadian penting dalam n jam ke depan, digabung jadi rentang. */
function lnbBahaya(b, k0, jam = 24) {
  const batas = new Date(b.r.langkah[k0].iso).getTime() + jam * 3600000;
  const ev = [];
  const tambah = (jenis, ikon, tingkat, judul, l, nilai) => {
    const lalu = ev.find((e) => e.jenis === jenis && e.akhir === l.k - 1);
    if (lalu) { lalu.akhir = l.k; lalu.lAkhir = l; if (nilai > lalu.puncak) lalu.puncak = nilai; lalu.tingkat = Math.max(lalu.tingkat, tingkat); return; }
    ev.push({ jenis, ikon, tingkat, judul, mulai: l.k, akhir: l.k, lMulai: l, lAkhir: l, puncak: nilai });
  };
  for (const l of b.r.langkah.slice(k0)) {
    if (new Date(l.iso).getTime() > batas) break;
    const cw = lnbCuacaKode(l);
    if (cw.ts) tambah("ts", "thunderstorm", 2, "Potensi badai petir (TS/CB)", l, l.cape);
    else if ((l.r ?? 0) >= 10) tambah("hujan", "rainy_heavy", 1, "Hujan lebat (+RA)", l, l.r);
    if (l.terbang && LNB_URUT[l.terbang.kode] >= 2) tambah("ifr", "visibility_off", LNB_URUT[l.terbang.kode] - 1, "Kondisi " + l.terbang.kode + ", wajib instrumen", l, LNB_URUT[l.terbang.kode]);
    const lt = lnbLandasTerbaik(l, b.landas);
    if (lt && Math.abs(lt.terbaik.silangG) >= 15) tambah("silang", "airwaves", Math.abs(lt.terbaik.silangG) >= 25 ? 2 : 1, "Angin silang kuat", l, Math.abs(lt.terbaik.silangG));
    if (lt && lt.terbaik.depan < -5) tambah("belakang", "u_turn_left", 1, "Angin belakang di semua landasan", l, -lt.terbaik.depan);
    if (l.g != null && l.g >= 25) tambah("hembusan", "wind_power", l.g >= 35 ? 2 : 1, "Hembusan kencang", l, l.g);
  }
  return ev;
}
const lnbRentang = (e, z) => {
  const a = e.lMulai.lok, bAkhir = new Date(e.lAkhir.lok.getTime() + e.lAkhir.dt * 3600000);
  const sama = a.getUTCDate() === bAkhir.getUTCDate();
  return `${lnbTgl(a)} ${lnJam(a)}–${sama ? "" : lnbTgl(bAkhir) + " "}${lnJam(bAkhir)} ${z}`;
};
const LNB_SATUAN = { ts: (x) => angka(x, 0) + " J/kg", hujan: (x) => angka(x, 1) + " mm/jam", ifr: () => "", silang: (x) => angka(x, 0) + " kt", belakang: (x) => angka(x, 0) + " kt", hembusan: (x) => angka(x, 0) + " kt" };

/* Kalimat gaya TAF untuk 24 jam ke depan. */
function lnbKalimatTaf(b, k0) {
  const z = b.r.zona.nama;
  const lk = b.r.langkah.slice(k0).filter((l) => new Date(l.iso) - new Date(b.r.langkah[k0].iso) < 24 * 3600000);
  const kat = lk.map((l) => l.terbang ? l.terbang.kode : null).filter(Boolean);
  if (!kat.length) return "Data kategori terbang belum tersedia.";
  const hitung = kat.reduce((o, k) => (o[k] = (o[k] || 0) + 1, o), {});
  const umum = Object.keys(hitung).sort((a, c) => hitung[c] - hitung[a])[0];
  const bag = [`Dalam 24 jam ke depan umumnya <b>${umum}</b>.`];
  // Periode yang lebih buruk dari kategori umum.
  const periode = [];
  for (const l of lk) {
    if (!l.terbang || LNB_URUT[l.terbang.kode] <= LNB_URUT[umum]) continue;
    const p = periode[periode.length - 1];
    if (p && p.akhir.k === l.k - 1 && p.kode === l.terbang.kode) p.akhir = l; else periode.push({ kode: l.terbang.kode, mulai: l, akhir: l });
  }
  for (const p of periode.slice(0, 3)) {
    const sebab = (p.mulai.ceil != null && p.mulai.ceil < 3000 ? "plafon " + lnPlafonKata(p.mulai.ceil) : "") +
      (p.mulai.v != null && p.mulai.v <= 8 ? (p.mulai.ceil != null && p.mulai.ceil < 3000 ? " dan " : "") + "jarak pandang " + angka(p.mulai.v, 1) + " km" : "");
    bag.push(`<b>${p.kode}</b> sekitar ${lnJam(p.mulai.lok)}–${lnJam(new Date(p.akhir.lok.getTime() + p.akhir.dt * 3600000))} ${z}${sebab ? " karena " + sebab : ""}.`);
  }
  const ts = lk.filter((l) => lnbCuacaKode(l).ts);
  if (ts.length) bag.push(`Potensi badai petir mulai sekitar ${lnJam(ts[0].lok)} ${z}.`);
  const anginMaks = lk.reduce((a, l) => Math.max(a, l.g ?? l.w ?? 0), 0);
  bag.push(`Angin/hembusan terkuat sekitar ${angka(anginMaks, 0)} kt.`);
  return bag.join(" ");
}

/* ---------- gambar ---------- */
function lnbKompas(b, l) {
  const lt = lnbLandasTerbaik(l, b.landas);
  const landasSvg = (b.landas || []).map((s, i) => {
    const arah = (parseInt(s, 10) % 36 || 36) * 10, geser = (i - ((b.landas.length - 1) / 2)) * 16;
    const [u1, u2] = s.split("/");
    return `<g transform="rotate(${arah} 100 100) translate(${geser} 0)">
      <rect x="93" y="38" width="14" height="124" rx="2" class="pb-rwy${lt && lt.terbaik.pasangan === s ? " pb-rwy--pakai" : ""}"/>
      <line x1="100" y1="46" x2="100" y2="154" class="pb-rwy-garis"/>
      <text x="100" y="172" class="pb-rwy-teks" transform="rotate(180 100 168)">${u1}</text>
      <text x="100" y="34" class="pb-rwy-teks">${u2}</text></g>`;
  }).join("");
  const panah = l.w != null && l.w >= 1 ? `<g transform="rotate(${l.d ?? 0} 100 100)">
      <line x1="100" y1="6" x2="100" y2="58" class="pb-panah"/><path d="M92 50 L100 64 L108 50 Z" class="pb-panah-ujung"/></g>` : "";
  return `<svg viewBox="0 0 200 200" class="pb-kompas" role="img" aria-label="Arah angin terhadap landasan">
    <circle cx="100" cy="100" r="92" class="pb-kompas-bingkai"/>
    ${[0, 90, 180, 270].map((a, i) => `<text x="100" y="20" class="pb-kompas-mata" transform="rotate(${a} 100 100)">${"UTSB"[i]}</text>`).join("")}
    ${landasSvg}${panah}
    <circle cx="100" cy="100" r="22" class="pb-kompas-tengah"/>
    <text x="100" y="98" class="pb-kompas-laju">${l.w == null ? "—" : Math.round(l.w)}</text>
    <text x="100" y="112" class="pb-kompas-sat">kt</text>
  </svg>`;
}

function lnbTabelLandas(b, l) {
  const lt = lnbLandasTerbaik(l, b.landas);
  if (!lt) return "";
  const baris = lt.semua.map((u) => {
    const dep = u.depan >= 0 ? `${angka(u.depan, 0)} kt depan` : `<span class="pb-jelek">${angka(-u.depan, 0)} kt belakang</span>`;
    const sil = Math.abs(u.silangG) >= 15 ? "pb-jelek" : Math.abs(u.silangG) >= 10 ? "pb-sedang" : "";
    const sisi = Math.round(u.silang) === 0 ? "" : u.silang > 0 ? " dari kanan" : " dari kiri";
    return `<tr class="${u === lt.terbaik ? "pb-pakai" : ""}"><th>RWY ${u.nama}</th><td>${dep}</td>
      <td class="${sil}">${angka(Math.abs(u.silang), 0)} kt${sisi}${l.g != null && Math.abs(u.silangG) - Math.abs(u.silang) >= 3 ? ` <small>(hembusan ${angka(Math.abs(u.silangG), 0)})</small>` : ""}</td></tr>`;
  }).join("");
  return `<table class="pb-landas"><thead><tr><th>Ujung</th><th>Depan/belakang</th><th>Silang</th></tr></thead><tbody>${baris}</tbody></table>
    <p class="pb-saran">${lnbIkon("flight_land")} Landasan yang disarankan: <b>RWY ${lt.terbaik.nama}</b></p>`;
}

function lnbBriefing() {
  const b = lnbDaftar.find((x) => x.icao === lnbPilihan) || lnbDaftar[0];
  if (!b) return;
  const k0 = lnbIndeks(b.r, lnbGeser), l = b.r.langkah[k0];
  const kat = l.terbang, td = lnbEmbun(l.t, l.h), cw = lnbCuacaKode(l);
  const bahaya = lnbBahaya(b, k0);
  const z = b.r.zona.nama;
  const kini = lnbIndeks(b.r, 0);
  const batas48 = new Date(b.r.langkah[kini].iso).getTime() + 48 * 3600000;
  const jam = b.r.langkah.slice(kini).filter((x) => new Date(x.iso).getTime() <= batas48);
  const sel = (isi, kls = "") => `<td class="${kls}">${isi}</td>`;
  const baris = (judul, f) => `<tr><th>${judul}</th>${jam.map(f).join("")}</tr>`;
  const tabel = `<table class="pb-jam-tabel">
    ${baris("Jam " + z, (x) => `<td class="pb-jam-kepala${x.k === k0 ? " pb-sekarang" : ""}">${x.jam === 0 || x === jam[0] ? `<small>${LN_HARI[x.lok.getUTCDay()]} ${x.lok.getUTCDate()}</small>` : "<small>&nbsp;</small>"}${lnJam(x.lok).slice(0, 2)}</td>`)}
    ${baris("Kategori", (x) => x.terbang ? sel(x.terbang.kode, "pb-kat " + x.terbang.kelas) : sel("—"))}
    ${baris("Angin kt", (x) => sel(x.w == null ? "—" : `<i style="transform:rotate(${(x.d ?? 0) + 180}deg)">${lnbIkon("navigation")}</i>${angka(x.w, 0)}`))}
    ${baris("Hembusan", (x) => sel(x.g == null ? "—" : angka(x.g, 0), x.g >= 25 ? "pb-jelek" : ""))}
    ${baris("Silang", (x) => { const t = lnbLandasTerbaik(x, b.landas); const s = t ? Math.abs(t.terbaik.silangG) : null; return sel(s == null ? "—" : angka(s, 0), s >= 15 ? "pb-jelek" : s >= 10 ? "pb-sedang" : ""); })}
    ${baris("Vis km", (x) => sel(x.v == null ? "—" : x.v >= 10 ? "10+" : angka(x.v, 1), x.v != null && x.v < 4.8 ? "pb-jelek" : x.v != null && x.v <= 8 ? "pb-sedang" : ""))}
    ${baris("Plafon ft", (x) => sel(x.ceil == null || x.ceil >= 30000 ? "—" : angka(Math.round(x.ceil / 100) * 100, 0), x.ceil != null && x.ceil < 1000 ? "pb-jelek" : x.ceil != null && x.ceil <= 3000 ? "pb-sedang" : ""))}
    ${baris("Hujan mm", (x) => sel(x.r == null || x.r < 0.1 ? "" : angka(x.r, 1), x.r >= 10 ? "pb-jelek" : x.r >= 2 ? "pb-sedang" : ""))}
    ${baris("Cuaca", (x) => sel(lnbCuacaKode(x).kode, lnbCuacaKode(x).ts ? "pb-jelek" : ""))}
    ${baris("QNH", (x) => sel(x.p == null ? "—" : Math.round(x.p)))}
  </table>`;

  $b("pb-isi").innerHTML = `
    <div class="pb-brief">
      <header class="pb-brief-kepala">
        <div>
          <span class="pb-icao">${b.icao}</span>
          <h3>${lnAman(b.pendek)}</h3>
          <small>${lnAman(b.kota)} · ${b.lat.toFixed(3)}°, ${b.lon.toFixed(3)}° · ${z} · Landasan ${b.landas.join(", ")}</small>
        </div>
        <div class="pb-brief-kat">
          ${kat ? `<span class="lnt-chip ${kat.kelas} pb-kat-besar">${kat.kode}</span><small>${kat.kata}</small>` : ""}
          <small class="pb-pukul">Prakiraan ${lnJam(l.lok)} ${z}, ${LN_HARI_PANJANG[l.lok.getUTCDay()]} ${l.lok.getUTCDate()} ${LN_BULAN[l.lok.getUTCMonth()]}</small>
        </div>
      </header>
      <div class="pb-metar">
        <small>${lnbIkon("code")} Ringkasan gaya METAR, disusun dari model · bukan METAR resmi</small>
        <code>${lnbMetar(b.icao, l)}</code>
      </div>
      <div class="pb-dua">
        <div class="pb-angin">
          ${lnbKompas(b, l)}
          <div>
            <p class="pb-angin-kata">Angin <b>${l.w == null ? "—" : angka(l.w, 0) + " kt"}</b> dari ${lnArah(l.d)} (${l.d == null ? "—" : Math.round(l.d) + "°"})${l.g != null ? `, hembusan <b>${angka(l.g, 0)} kt</b>` : ""}</p>
            ${lnbTabelLandas(b, l)}
          </div>
        </div>
        <div class="pb-kisi">
          <div><small>Jarak pandang</small><b>${l.v == null ? "—" : l.v >= 10 ? "≥10 km" : angka(l.v, 1) + " km"}</b></div>
          <div><small>Plafon awan</small><b>${lnPlafonKata(l.ceil)}</b><small>tutupan ${angka(l.c, 0)}%</small></div>
          <div><small>Suhu / titik embun</small><b>${angka(l.t, 0)}° / ${angka(td, 0)}°</b>${l.t != null && td != null && l.t - td < 2 ? `<small class="pb-jelek">selisih kecil, rawan kabut</small>` : `<small>selisih ${angka(l.t - td, 0)}°</small>`}</div>
          <div><small>QNH ≈ tekanan muka laut</small><b>${l.p == null ? "—" : Math.round(l.p) + " hPa"}</b></div>
          <div><small>Hujan</small><b>${l.r == null ? "—" : angka(l.r, 1) + " mm/jam"}</b><small>${cw.kode || "tanpa cuaca"}</small></div>
          <div><small>CAPE, bahan badai</small><b>${l.cape == null ? "—" : angka(l.cape, 0) + " J/kg"}</b><small>${l.cape >= 2500 ? "sangat labil" : l.cape >= 1000 ? "labil" : "stabil"}</small></div>
        </div>
      </div>
      <div class="pb-taf">${lnbIkon("event_note")}<p>${lnbKalimatTaf(b, k0)}</p></div>
      <div class="pb-bahaya">
        <h4>Hal yang perlu diwaspadai, 24 jam</h4>
        ${bahaya.length ? `<ul>${bahaya.slice(0, 6).map((e) => `<li class="pb-bahaya--${e.tingkat}">${lnbIkon(e.ikon)}<span><b>${e.judul}</b>
          <small>${lnbRentang(e, z)}${LNB_SATUAN[e.jenis](e.puncak) ? " · puncak " + LNB_SATUAN[e.jenis](e.puncak) : ""}</small></span></li>`).join("")}</ul>`
          : `<p class="pb-aman">${lnbIkon("verified")} Tidak ada badai petir, angin silang kuat, atau kondisi IFR dalam 24 jam ke depan.</p>`}
      </div>
      <h4 class="pb-sub">48 jam ke depan, waktu ${z}</h4>
      <div class="pb-jam-gulir">${tabel}</div>
    </div>`;
  const kiniEl = $b("pb-isi").querySelector(".pb-sekarang");
  if (kiniEl) kiniEl.closest(".pb-jam-gulir").scrollLeft = Math.max(0, kiniEl.offsetLeft - 120);
}

function lnbPapan() {
  const waktuIso = lnbDaftar[0].r.langkah[lnbIndeks(lnbDaftar[0].r, lnbGeser)].iso;
  $b("pb-waktu").innerHTML = LNB_GESER.map((j) => `<button type="button" role="tab" data-j="${j}" class="${j === lnbGeser ? "aktif" : ""}">${j === 0 ? "Sekarang" : "+" + j + " jam"}</button>`).join("")
    + `<small>${wib(waktuIso, "tanggal")}, ${wib(waktuIso, "jam")}</small>`;
  $b("pb-waktu").querySelectorAll("button").forEach((x) => x.onclick = () => { lnbGeser = +x.dataset.j; lnbPapan(); lnbBriefing(); });

  const hitung = { VFR: 0, MVFR: 0, IFR: 0, LIFR: 0 };
  const baris = lnbDaftar.map((b) => {
    const l = b.r.langkah[lnbIndeks(b.r, lnbGeser)];
    const kat = l.terbang, lt = lnbLandasTerbaik(l, b.landas), cw = lnbCuacaKode(l), td = lnbEmbun(l.t, l.h);
    if (kat) hitung[kat.kode]++;
    if (lnbPenanda[b.icao]) lnbPenanda[b.icao].setStyle({ fillColor: kat ? LNB_WARNA[kat.kode] : "#94a3b8" });
    const angin = l.w == null ? "—" : l.w < 1 ? "Tenang" : `${String((Math.round((l.d ?? 0) / 10) * 10) % 360 || 360).padStart(3, "0")}° ${angka(l.w, 0)}${l.g != null && l.g >= l.w + 10 ? "G" + angka(l.g, 0) : ""} kt`;
    const sil = lt ? Math.abs(lt.terbaik.silangG) : null;
    return `<tr data-icao="${b.icao}" class="${b.icao === lnbPilihan ? "pb-pilih-baris" : ""}" tabindex="0">
      <td><b class="pb-icao-kecil">${b.icao}</b><span class="pb-kota">${lnAman(b.kota)}</span></td>
      <td>${kat ? `<span class="lnt-chip ${kat.kelas}">${kat.kode}</span>` : "—"}</td>
      <td class="pb-mono">${angin}</td>
      <td class="pb-mono ${sil >= 15 ? "pb-jelek" : sil >= 10 ? "pb-sedang" : ""}">${lt ? `${lt.terbaik.nama} · ${angka(sil, 0)} kt` : "—"}</td>
      <td class="pb-mono">${l.v == null ? "—" : l.v >= 10 ? "10+ km" : angka(l.v, 1) + " km"}</td>
      <td class="pb-mono">${l.ceil == null || l.ceil >= 30000 ? "—" : angka(Math.round(l.ceil / 100) * 100, 0) + " ft"}</td>
      <td class="pb-mono pb-sembunyi-hp">${l.t == null ? "—" : Math.round(l.t) + "/" + (td == null ? "—" : Math.round(td))}</td>
      <td class="pb-mono pb-sembunyi-hp">${l.p == null ? "—" : Math.round(l.p)}</td>
      <td class="pb-mono ${cw.ts ? "pb-jelek" : ""}">${cw.kode || "—"}</td>
    </tr>`;
  }).join("");
  $b("pb-papan").innerHTML = `<table class="pb-tabel">
    <thead><tr><th>Bandara</th><th>Kat.</th><th>Angin</th><th>Silang</th><th>Vis</th><th>Plafon</th><th class="pb-sembunyi-hp">T/Td</th><th class="pb-sembunyi-hp">QNH</th><th>Cuaca</th></tr></thead>
    <tbody>${baris}</tbody></table>`;
  $b("pb-papan").querySelectorAll("tr[data-icao]").forEach((tr) => {
    const pilih = () => { lnbPilih(tr.dataset.icao); $b("pb-briefing").scrollIntoView({ behavior: "smooth", block: "start" }); };
    tr.onclick = pilih;
    tr.onkeydown = (e) => { if (e.key === "Enter") pilih(); };
  });
  $b("pb-hitung").innerHTML = Object.entries(hitung).map(([k, n]) => `<div class="pb-hitung-${k.toLowerCase()}"><b>${n}</b><span>${k}</span></div>`).join("");
  const buruk = lnbDaftar.filter((b) => { const l = b.r.langkah[lnbIndeks(b.r, lnbGeser)]; return l.terbang && LNB_URUT[l.terbang.kode] >= 2; });
  const ts = lnbDaftar.filter((b) => lnbCuacaKode(b.r.langkah[lnbIndeks(b.r, lnbGeser)]).ts);
  $b("pb-kalimat").innerHTML = `${hitung.VFR} dari ${lnbDaftar.length} bandara utama diperkirakan <b>VFR</b> ${lnbGeser ? lnbGeser + " jam lagi" : "saat ini"}.`
    + (buruk.length ? ` Kondisi instrumen (IFR/LIFR) di ${buruk.map((b) => b.icao).join(", ")}.` : " Tidak ada bandara dengan kondisi IFR atau LIFR.")
    + (ts.length ? ` Potensi badai petir di ${ts.map((b) => b.icao).join(", ")}.` : "");
}

function lnbPilih(icao) {
  lnbPilihan = icao;
  localStorage.setItem("ln-bandara", icao);
  history.replaceState(null, "", "#" + icao);
  $b("pb-bandara").value = icao;
  document.querySelectorAll("#pb-papan tr[data-icao]").forEach((tr) => tr.classList.toggle("pb-pilih-baris", tr.dataset.icao === icao));
  Object.entries(lnbPenanda).forEach(([k, m]) => m.setStyle({ weight: k === icao ? 3 : 1, color: k === icao ? "#0f172a" : "#fff" }));
  lnbBriefing();
}

function lnbPasangPeta() {
  if (typeof L === "undefined") return;
  lnbPeta = L.map("pb-peta", { zoomControl: false, attributionControl: false, scrollWheelZoom: false }).setView([-2.5, 118], 4);
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", { maxZoom: 10 }).addTo(lnbPeta);
  L.control.zoom({ position: "bottomright" }).addTo(lnbPeta);
  for (const b of lnbDaftar) {
    lnbPenanda[b.icao] = L.circleMarker([b.lat, b.lon], { radius: 7, weight: 1, color: "#fff", fillOpacity: 0.95, fillColor: "#94a3b8" })
      .bindTooltip(`<b>${b.icao}</b> ${lnAman(b.kota)}`, { direction: "top", offset: [0, -6] })
      .on("click", () => lnbPilih(b.icao)).addTo(lnbPeta);
  }
  const pas = () => { lnbPeta.invalidateSize(); lnbPeta.fitBounds(lnbDaftar.map((b) => [b.lat, b.lon]), { padding: [24, 24] }); };
  pas();
  setTimeout(pas, 400);
  addEventListener("resize", () => lnbPeta.invalidateSize());
}

/* ---------- briefing rute ---------- */
/* Titik di lingkaran besar antara dua koordinat, f dari 0 sampai 1. */
function lnbAntara(a1, o1, a2, o2, f) {
  const r = Math.PI / 180, p1 = a1 * r, l1 = o1 * r, p2 = a2 * r, l2 = o2 * r;
  const d = 2 * Math.asin(Math.sqrt(Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2));
  if (d === 0) return [a1, o1];
  const A = Math.sin((1 - f) * d) / Math.sin(d), B = Math.sin(f * d) / Math.sin(d);
  const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2);
  const y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2);
  const zz = A * Math.sin(p1) + B * Math.sin(p2);
  return [Math.atan2(zz, Math.sqrt(x * x + y * y)) / r, Math.atan2(y, x) / r];
}
function lnbNilaiPada(seri, times, ms) {
  let k = 0;
  times.forEach((t, i) => { if (Math.abs(new Date(t) - ms) < Math.abs(new Date(times[k]) - ms)) k = i; });
  const v = (n) => (seri[n] ? seri[n][k] : null);
  return { r: v("rain"), cape: v("cape"), c: v("cloud"), w: v("wind"), d: v("wdir") };
}
function lnbKelasRute(x) {
  if (!x) return { k: "kosong", kata: "Tanpa data" };
  const r = x.r ?? 0, cape = x.cape ?? 0;
  if ((cape >= 1500 && r >= 2) || r >= 10) return { k: "merah", kata: "Badai petir / hujan sangat deras" };
  if ((cape >= 1000 && r >= 0.5) || r >= 2) return { k: "kuning", kata: "Awan konvektif, hujan" };
  if ((x.c ?? 0) >= 85) return { k: "abu", kata: "Awan tebal" };
  return { k: "hijau", kata: "Tenang" };
}
async function lnbAmbilBanyak(titik, maks = 6) {
  const hasil = new Array(titik.length).fill(null);
  let i = 0;
  const kerja = async () => {
    while (i < titik.length) {
      const j = i++;
      try { hasil[j] = await lnAmbilSel(titik[j][0], titik[j][1]); } catch { hasil[j] = null; }
    }
  };
  await Promise.all(Array.from({ length: maks }, kerja));
  return hasil;
}
function lnbKotaTerdekat(lat, lon) {
  let dekat = null;
  lnbTitik.places.forEach((p) => {
    if (p[3]) return;
    const km = lnJarakKm(lat, lon, p[1], p[2]);
    if (!dekat || km < dekat.km) dekat = { nama: p[0].replace(/^(Kabupaten|Kota) /, ""), km };
  });
  return dekat && dekat.km < 120 ? "dekat " + dekat.nama : "di atas laut";
}

async function lnbRute(e) {
  if (e) e.preventDefault();
  const asal = lnbDaftar.find((b) => b.icao === $b("pb-dari").value), tuju = lnbDaftar.find((b) => b.icao === $b("pb-ke").value);
  const out = $b("pb-rute-isi");
  if (!asal || !tuju || asal === tuju) { out.innerHTML = `<div class="dt-kosong">Pilih dua bandara yang berbeda.</div>`; return; }
  const etd = new Date($b("pb-etd").value).getTime(), laju = +$b("pb-laju").value;
  const km = lnJarakKm(asal.lat, asal.lon, tuju.lat, tuju.lon), nm = km / 1.852;
  const jamTerbang = nm / laju + 0.25;   // + 15 menit naik dan turun
  const eta = etd + jamTerbang * 3600000;
  const n = Math.max(4, Math.min(60, Math.ceil(km / 50)));
  const titik = Array.from({ length: n + 1 }, (_, i) => lnbAntara(asal.lat, asal.lon, tuju.lat, tuju.lon, i / n));
  out.innerHTML = `<div class="dt-kosong">${lnbIkon("progress_activity", "pb-putar")} Mengambil prakiraan di ${n + 1} titik sepanjang rute…</div>`;
  const sel = await lnbAmbilBanyak(titik);
  const profil = titik.map((p, i) => {
    const f = i / n, ms = etd + f * jamTerbang * 3600000;
    const nilai = sel[i] ? lnbNilaiPada(sel[i].seri, sel[i].times, ms) : null;
    return { lat: p[0], lon: p[1], km: f * km, ms, nilai, kelas: lnbKelasRute(nilai) };
  });
  // Bagian rute yang perlu diwaspadai, titik berurutan dengan kelas sama digabung.
  const ruas = [];
  for (const p of profil) {
    if (p.kelas.k !== "merah" && p.kelas.k !== "kuning") continue;
    const akhir = ruas[ruas.length - 1];
    if (akhir && akhir.k === p.kelas.k && p.km - akhir.sampai <= km / n + 1) { akhir.sampai = p.km; akhir.pAkhir = p; }
    else ruas.push({ k: p.kelas.k, kata: p.kelas.kata, dari: p.km, sampai: p.km, p, pAkhir: p });
  }
  const zA = asal.r.zona, zT = tuju.r.zona;
  const lokJam = (ms, z) => { const d = lnLokal(new Date(ms).toISOString(), z); return `${lnbTgl(d)} ${lnJam(d).replace(".00", "." + String(new Date(ms).getUTCMinutes()).padStart(2, "0"))} ${z.nama}`; };
  const ujung = (b, ms, label) => {
    let k = 0;
    b.r.langkah.forEach((l, i) => { if (Math.abs(new Date(l.iso) - ms) < Math.abs(new Date(b.r.langkah[k].iso) - ms)) k = i; });
    const l = b.r.langkah[k], lt = lnbLandasTerbaik(l, b.landas);
    return `<div class="pb-ujung"><small>${label}</small><b>${b.icao}</b><span>${lnAman(b.kota)}</span>
      ${l.terbang ? `<span class="lnt-chip ${l.terbang.kelas}">${l.terbang.kode}</span>` : ""}
      <code>${lnbMetar(b.icao, l)}</code>
      ${lt ? `<small>RWY ${lt.terbaik.nama}: ${lt.terbaik.depan >= 0 ? angka(lt.terbaik.depan, 0) + " kt depan" : angka(-lt.terbaik.depan, 0) + " kt belakang"}, silang ${angka(Math.abs(lt.terbaik.silangG), 0)} kt</small>` : ""}</div>`;
  };
  const merah = profil.filter((p) => p.kelas.k === "merah").length, kuning = profil.filter((p) => p.kelas.k === "kuning").length;
  const vonis = merah ? { k: "merah", t: "Ada sel badai petir di jalur. Pertimbangkan menghindar atau menunda." }
    : kuning ? { k: "kuning", t: "Ada awan konvektif dan hujan di sebagian jalur, siapkan guncangan ringan sampai sedang." }
    : { k: "hijau", t: "Jalur umumnya tenang di lapisan permukaan." };
  out.innerHTML = `
    <div class="pb-rute-ringkas">
      <div><small>Jarak</small><b>${angka(km, 0)} km</b><small>${angka(nm, 0)} NM</small></div>
      <div><small>Waktu terbang</small><b>${Math.floor(jamTerbang)} j ${Math.round((jamTerbang % 1) * 60)} m</b><small>${laju} kt + 15 m naik/turun</small></div>
      <div><small>Berangkat</small><b>${lokJam(etd, zA)}</b></div>
      <div><small>Tiba</small><b>${lokJam(eta, zT)}</b></div>
    </div>
    <div class="pb-vonis pb-vonis--${vonis.k}">${lnbIkon(vonis.k === "hijau" ? "verified" : "warning")}<p>${vonis.t}</p></div>
    <div class="pb-profil" role="img" aria-label="Profil cuaca sepanjang rute">
      ${profil.map((p) => `<i class="pb-p-${p.kelas.k}" title="km ${angka(p.km, 0)} · ${p.kelas.kata}${p.nilai ? ` · hujan ${angka(p.nilai.r, 1)} mm/jam, CAPE ${angka(p.nilai.cape, 0)}` : ""}"></i>`).join("")}
    </div>
    <div class="pb-profil-skala"><span>${asal.icao}</span><span>${angka(km / 2, 0)} km</span><span>${tuju.icao}</span></div>
    <div class="pb-rute-dua">
      <div class="pb-rute-peta" id="pb-rute-peta"></div>
      <div>
        <div class="pb-ujung-dua">${ujung(asal, etd, "Saat berangkat")}${ujung(tuju, eta, "Saat tiba")}</div>
        <h4 class="pb-sub">Bagian rute yang perlu diwaspadai</h4>
        ${ruas.length ? `<ul class="pb-ruas">${ruas.map((r) => `<li class="pb-ruas--${r.k}"><b>km ${angka(r.dari, 0)}–${angka(r.sampai, 0)}</b>
          <span>${r.kata}, ${lnbKotaTerdekat(r.p.lat, r.p.lon)}</span><small>dilintasi sekitar ${lokJam(r.p.ms, lnZona(r.p.lon))}</small></li>`).join("")}</ul>`
          : `<p class="pb-aman">${lnbIkon("verified")} Tidak ada ruas dengan awan konvektif atau hujan berarti.</p>`}
        <p class="pb-redup">Hanya cuaca lapisan permukaan dari GFS. Angin dan turbulensi di ketinggian jelajah tidak tersedia di data situs ini.</p>
      </div>
    </div>`;
  // Peta rute.
  if (typeof L !== "undefined") {
    if (lnbPetaRute) { lnbPetaRute.remove(); lnbPetaRute = null; }
    lnbPetaRute = L.map("pb-rute-peta", { zoomControl: false, attributionControl: false, scrollWheelZoom: false });
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", { maxZoom: 10 }).addTo(lnbPetaRute);
    const warna = { hijau: "#16a34a", kuning: "#f59e0b", merah: "#dc2626", abu: "#64748b", kosong: "#cbd5e1" };
    for (let i = 0; i < profil.length - 1; i++) {
      L.polyline([[profil[i].lat, profil[i].lon], [profil[i + 1].lat, profil[i + 1].lon]], { color: warna[profil[i].kelas.k], weight: 6, opacity: 0.9 }).addTo(lnbPetaRute);
    }
    [asal, tuju].forEach((b) => L.circleMarker([b.lat, b.lon], { radius: 7, color: "#0f172a", weight: 2, fillColor: "#fff", fillOpacity: 1 })
      .bindTooltip(b.icao, { permanent: true, direction: "top", offset: [0, -6], className: "pb-tip" }).addTo(lnbPetaRute));
    lnbPetaRute.fitBounds(profil.map((p) => [p.lat, p.lon]), { padding: [30, 30] });
  }
  history.replaceState(null, "", `#rute=${asal.icao}-${tuju.icao}`);
}

function lnbIsiForm() {
  const opsi = lnbDaftar.map((b) => `<option value="${b.icao}">${b.icao} · ${lnAman(b.kota)}</option>`).join("");
  $b("pb-bandara").innerHTML = opsi;
  $b("pb-dari").innerHTML = opsi;
  $b("pb-ke").innerHTML = opsi;
  $b("pb-dari").value = "WIII";
  $b("pb-ke").value = "WADD";
  // Jam berangkat: per jam dari jam sekarang sampai 36 jam ke depan.
  const kini = Date.now() - 3600000;
  const jam = lnbTitik.times.filter((t) => { const ms = new Date(t).getTime(); return ms >= kini && ms <= Date.now() + 36 * 3600000; });
  $b("pb-etd").innerHTML = jam.map((t) => `<option value="${t}">${wib(t, "tanggal")} ${wib(t, "jam")}</option>`).join("");
  if (jam[1]) $b("pb-etd").value = jam[1];
  $b("pb-bandara").onchange = (e) => lnbPilih(e.target.value);
  $b("pb-form").onsubmit = lnbRute;
  $b("pb-tukar").onclick = () => { const a = $b("pb-dari").value; $b("pb-dari").value = $b("pb-ke").value; $b("pb-ke").value = a; };
}

async function lnbMulai() {
  try {
    const [titik, bandara] = await Promise.all([lnAmbilTitik(), fetch("data/bandara.json").then((r) => r.json())]);
    lnbTitik = titik;
    const landas = Object.fromEntries(bandara.map((b) => [b.icao, b.landas || []]));
    lnbDaftar = titik.places.map((p, i) => ({ p, i })).filter(({ p }) => p[3]).map(({ p, i }) => {
      const [nama, lat, lon, icao] = p;
      const isi = nama.replace(/^Bandara /, "").split(", ");
      return { icao, nama, pendek: isi[0], kota: isi[1] || isi[0].replace(/^Internasional /, ""), lat, lon, landas: landas[icao] || [], r: lnRingkasTempat(titik, i) };
    });
    if (!lnbDaftar.length) throw new Error("titik.json belum memuat bandara");
  } catch (err) {
    const pesan = `<div class="dt-kosong">Data bandara belum tersedia (${lnAman(err.message)}). Jalankan workflow <b>Perbarui data</b>.</div>`;
    ["pb-papan", "pb-isi"].forEach((id) => $b(id).innerHTML = pesan);
    $b("pb-kalimat").textContent = "Data belum tersedia.";
    return;
  }
  const hash = decodeURIComponent(location.hash.slice(1));
  const rute = hash.match(/^rute=(\w{4})-(\w{4})$/);
  lnbPilihan = lnbDaftar.some((b) => b.icao === hash) ? hash : localStorage.getItem("ln-bandara") || "WILL";
  if (!lnbDaftar.some((b) => b.icao === lnbPilihan)) lnbPilihan = lnbDaftar[0].icao;
  lnbIsiForm();
  lnbPasangPeta();
  lnbPapan();
  lnbPilih(lnbPilihan);
  if (rute) { $b("pb-dari").value = rute[1]; $b("pb-ke").value = rute[2]; lnbRute(); $b("pb-rute").scrollIntoView(); }
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", lnbMulai);
else lnbMulai();
