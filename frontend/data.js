/* Halaman Data, dasbor pembaca.
   Membaca catalog.json (tab Parameter model) dan titik.json (semua tab lain).
   Semua isi di dalam satu IIFE, jadi tidak menambah nama global apa pun. */
(function () {
  const $ = (id) => document.getElementById(id);
  const tip = $("tip");

  /* Warna ikon parameter, sama dengan daftar kanan di peta. */
  const WARNA = {
    wind_surface: "linear-gradient(135deg,#3b82f6,#22c55e,#eab308)",
    rain_surface: "linear-gradient(135deg,#1e3a8a,#06b6d4,#a3e635)",
    rain_accum_surface: "linear-gradient(135deg,#0ea5e9,#facc15,#ef4444)",
    temp_surface: "linear-gradient(135deg,#7c3aed,#22c55e,#f97316,#dc2626)",
    humidity_surface: "linear-gradient(135deg,#f59e0b,#14b8a6,#2563eb)",
    cloud_surface: "linear-gradient(135deg,#334155,#cbd5e1)",
    pressure_surface: "linear-gradient(135deg,#a855f7,#38bdf8,#f472b6)",
    storm_potential: "linear-gradient(135deg,#16a34a,#facc15,#dc2626,#7e22ce)",
    cin_surface: "linear-gradient(135deg,#475569,#94a3b8,#e2e8f0)",
    gust_surface: "linear-gradient(135deg,#0ea5e9,#f59e0b,#dc2626)",
    visibility_surface: "linear-gradient(135deg,#7c3aed,#ec4899,#e2e8f0)",
    ceiling_surface: "linear-gradient(135deg,#6366f1,#22d3ee,#e0f2fe)",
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
  /* Warna kategori hujan harian BMKG, tingkat 0 sampai 5. */
  const WARNA_HUJAN = ["#334155", "#7dd3fc", "#38bdf8", "#2563eb", "#7c3aed", "#db2777"];

  const ikon = (n, k = "") => `<span class="material-symbols-outlined ${k}">${n}</span>`;
  const pendek = (n) => n.replace(/^(Kabupaten|Kota|Bandara)( Administrasi)? /, "");
  const jenisTempat = (n) => n.startsWith("Kota") ? "Kota" : n.startsWith("Kabupaten") ? "Kabupaten" : "";

  /* ---------- Tab ---------- */
  const tabAwal = (location.hash.slice(1) || localStorage.getItem("ln-data-tab") || "ringkas");
  function bukaTab(nama) {
    if (!document.querySelector(`[data-panel="${nama}"]`)) nama = "ringkas";
    document.querySelectorAll("#dt-tab button").forEach((b) => b.classList.toggle("aktif", b.dataset.tab === nama));
    document.querySelectorAll(".dt-panel").forEach((p) => p.hidden = p.dataset.panel !== nama);
    // Pemilih hari tidak berlaku untuk peringatan, bandara, dan parameter model.
    $("dt-hari").style.visibility = (nama === "ringkas" || nama === "kota") ? "visible" : "hidden";
    localStorage.setItem("ln-data-tab", nama);
    history.replaceState(null, "", "#" + nama);
  }
  document.querySelectorAll("#dt-tab button").forEach((b) => b.onclick = () => bukaTab(b.dataset.tab));
  bukaTab(tabAwal);

  /* Klik kota mana pun membukanya di peta. */
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-kota]");
    if (!a) return;
    localStorage.setItem("ln-kota", a.dataset.kota);
    if (a.tagName !== "A") location.href = "peta.html";
  });

  /* ---------- Kartu cuaca satu tempat untuk satu hari ---------- */
  function kartuKota(r, k) {
    const d = r.hari[Math.min(k, r.hari.length - 1)];
    const w = lnPeringatan(d);
    return `<button type="button" class="dt-kota" data-kota="${r.nama}" style="--tingkat:${WARNA_HUJAN[d.kategori.tingkat]}">
      <span class="dt-kota-atas"><b>${pendek(r.nama)}</b><small>${jenisTempat(r.nama)} · ${r.zona.nama}</small></span>
      <span class="dt-kota-tengah">${ikon(d.kondisi.ikon, "dt-kota-ikon " + d.kondisi.kelas)}
        <span class="dt-kota-suhu">${angka(d.max, 0)}°<small>${angka(d.min, 0)}°</small></span></span>
      <span class="dt-kota-kata">${d.kategori.tingkat ? d.kategori.kata : d.kondisi.kata}</span>
      <span class="dt-kota-bawah">
        <span title="Hujan sehari">${ikon("water_drop")}${angka(d.hujan, 0)} mm</span>
        <span title="Angin terkencang">${ikon("air")}${angka(d.anginMaks, 0)} kt</span>
        <span title="Terasa paling panas">${ikon("thermostat")}${angka(d.terasaMaks, 0)}°</span>
      </span>
      ${w.length ? `<span class="dt-kota-catat">${w.map((x) => x.kata).join(" · ")}</span>` : ""}
    </button>`;
  }

  /* ---------- Semua yang memakai titik.json ---------- */
  const IBU_KOTA = ["Kota Banda Aceh", "Kota Medan", "Kota Padang", "Kota Pekanbaru", "Kota Jambi",
    "Kota Palembang", "Kota Pangkal Pinang", "Kota Bengkulu", "Kota Bandar Lampung", "Kota Tanjung Pinang",
    "Kota Serang", "Kota Administrasi Jakarta Pusat", "Kota Bandung", "Kota Semarang",
    "Kota Yogyakarta", "Kota Surabaya", "Kota Denpasar", "Kota Mataram", "Kota Kupang",
    "Kota Pontianak", "Kota Palangka Raya", "Kota Banjarmasin", "Kota Samarinda",
    "Kabupaten Bulungan", "Kota Manado", "Kota Palu", "Kota Makassar", "Kota Kendari",
    "Kota Gorontalo", "Kabupaten Mamuju", "Kota Ambon", "Kota Ternate",
    "Kota Jayapura", "Kabupaten Manokwari", "Kota Sorong"];

  Promise.all([lnAmbilTitik(), fetch("data/bandara.json").then((r) => r.json()).catch(() => [])]).then(([titik, daftarBandara]) => {
    // Tab Bandara cukup bandara utama; semua 226 bandara ada di halaman Penerbangan.
    const utama = new Set(daftarBandara.filter((b) => b.kelas === "utama").map((b) => b.icao));
    const rangkum = titik.places.map((_, i) => lnRingkasTempat(titik, i));
    const semua = rangkum.filter((r) => !r.icao);
    const bandara = rangkum.filter((r) => r.icao && (!utama.size || utama.has(r.icao)));
    const jumlahHari = Math.min(...semua.map((r) => r.hari.length));
    let pilih = 0;

    /* Peringatan dihitung sekali, tidak bergantung hari yang dipilih. */
    const ada = [];
    for (const r of semua) for (const e of lnPeringatanDini(r)) ada.push({ r, e });
    ada.sort((a, b) => b.e.tingkat - a.e.tingkat || a.e.mulaiMs - b.e.mulaiMs);
    const lokasiWaspada = new Set(ada.map((x) => x.r.nama)).size;
    if (lokasiWaspada) { $("dt-badge").hidden = false; $("dt-badge").textContent = lokasiWaspada; }

    function gambarHari() {
      $("dt-hari").innerHTML = Array.from({ length: jumlahHari }, (_, k) => {
        const d = semua[0].hari[k].lok;
        const nama = k === 0 ? "Hari ini" : k === 1 ? "Besok" : LN_HARI_PANJANG[d.getUTCDay()].slice(0, 3);
        return `<button type="button" class="${k === pilih ? "aktif" : ""}" data-k="${k}">${nama}<small>${d.getUTCDate()} ${LN_BULAN[d.getUTCMonth()]}</small></button>`;
      }).join("");
      $("dt-hari").querySelectorAll("button").forEach((b) => b.onclick = () => { pilih = +b.dataset.k; gambar(); });
    }

    function gambar() {
      gambarHari();
      const h = semua.map((r) => ({ r, h: r.hari[Math.min(pilih, r.hari.length - 1)] }));
      const puncak = (f) => h.reduce((a, b) => (f(b) > f(a) ? b : a));
      const basah = puncak((x) => x.h.hujan), panas = puncak((x) => x.h.terasaMaks), angin = puncak((x) => x.h.anginMaks);
      const dLok = semua[0].hari[pilih].lok;
      const namaHari = pilih === 0 ? "hari ini" : pilih === 1 ? "besok" : LN_HARI_PANJANG[dLok.getUTCDay()];

      $("dt-judul").innerHTML = `Cuaca Indonesia <span>${LN_HARI_PANJANG[dLok.getUTCDay()]}, ${dLok.getUTCDate()} ${LN_BULAN[dLok.getUTCMonth()]}</span>`;
      const nHujan = h.filter((x) => x.h.hujan >= 0.5).length;
      const nLebat = h.filter((x) => x.h.hujan >= 50).length;
      $("dt-kalimat").innerHTML = `Hujan diperkirakan turun di <b>${nHujan} dari ${h.length}</b> kota dan kabupaten ${namaHari}` +
        (nLebat ? `, <b>${nLebat}</b> di antaranya hujan lebat atau lebih.` : ", umumnya ringan sampai sedang.") +
        ` Hujan terbanyak di <b>${pendek(basah.r.nama)}</b> sekitar ${angka(basah.h.hujan, 0)} mm.` +
        (ada.length ? ` Ada <b>${lokasiWaspada} lokasi</b> dengan potensi cuaca berbahaya dalam 48 jam ke depan.` : " Tidak ada potensi cuaca berbahaya dalam 48 jam ke depan.");

      /* Empat angka besar. */
      const stat = (warna, ik, judul, nilai, satuan, sub, kota) => `
        <button type="button" class="dt-stat-kartu" ${kota ? `data-kota="${kota}"` : ""} style="--warna:${warna}">
          <span class="dt-stat-ikon">${ikon(ik)}</span>
          <small>${judul}</small>
          <b>${nilai}<i>${satuan}</i></b>
          <span>${sub}</span>
        </button>`;
      $("dt-stat").innerHTML =
        stat("linear-gradient(135deg,#0ea5e9,#2563eb)", "rainy", "Hujan terbanyak", angka(basah.h.hujan, 0), "mm", pendek(basah.r.nama), basah.r.nama) +
        stat("linear-gradient(135deg,#f59e0b,#dc2626)", "heat", "Terasa terpanas", angka(panas.h.terasaMaks, 0), "°C", pendek(panas.r.nama), panas.r.nama) +
        stat("linear-gradient(135deg,#22c55e,#0891b2)", "air", "Angin terkencang", angka(angin.h.anginMaks, 0), "kt", pendek(angin.r.nama), angin.r.nama) +
        `<button type="button" class="dt-stat-kartu" data-buka-tab="waspada" style="--warna:linear-gradient(135deg,#f97316,#b91c1c)">
          <span class="dt-stat-ikon">${ikon("notifications_active")}</span><small>Peringatan dini</small>
          <b>${lokasiWaspada}<i>lokasi</i></b><span>${ada.filter((x) => x.e.tingkat >= 2).length} kejadian Siaga atau Awas</span></button>`;
      document.querySelector("[data-buka-tab]").onclick = () => { bukaTab("waspada"); scrollTo({ top: 0, behavior: "smooth" }); };

      /* Sebaran kategori hujan. */
      const hitung = [0, 0, 0, 0, 0, 0];
      h.forEach((x) => hitung[x.h.kategori.tingkat]++);
      const KATA = ["Tidak hujan", "Ringan", "Sedang", "Lebat", "Sangat lebat", "Ekstrem"];
      $("dt-sebaran").innerHTML = hitung.map((n, t) => n ? `<span style="flex:${n};background:${WARNA_HUJAN[t]}" title="${KATA[t]}: ${n}">${n / h.length > 0.06 ? n : ""}</span>` : "").join("");
      $("dt-sebaran-ket").innerHTML = hitung.map((n, t) =>
        `<span><i style="background:${WARNA_HUJAN[t]}"></i>${KATA[t]} <b>${n}</b></span>`).join("");

      $("dt-ibukota").innerHTML = IBU_KOTA.map((n) => semua.find((r) => r.nama === n)).filter(Boolean).map((r) => kartuKota(r, pilih)).join("");

      /* Tab Kota: peringkat. */
      const urut = (f) => [...h].sort((a, b) => f(b) - f(a)).slice(0, 10);
      const papan = (judul, ik, warna, isi, nilai) => {
        const maks = nilai(isi[0]) || 1;
        return `<div class="dt-papan"><h3 style="--warna:${warna}">${ikon(ik)}${judul}</h3><ol>${isi.map((x, i) => `
          <li><a href="peta.html" data-kota="${x.r.nama}"><em>${i + 1}</em>${pendek(x.r.nama)}</a>
            <b>${angka(nilai(x), 0)}</b><span class="dt-batang"><i style="width:${(nilai(x) / maks) * 100}%;background:${warna}"></i></span></li>`).join("")}</ol></div>`;
      };
      $("dt-peringkat").innerHTML =
        papan("Hujan terbanyak (mm)", "rainy", "linear-gradient(90deg,#0ea5e9,#2563eb)", urut((x) => x.h.hujan), (x) => x.h.hujan) +
        papan("Terasa terpanas (°C)", "heat", "linear-gradient(90deg,#f59e0b,#dc2626)", urut((x) => x.h.terasaMaks), (x) => x.h.terasaMaks) +
        papan("Angin terkencang (kt)", "air", "linear-gradient(90deg,#22c55e,#0891b2)", urut((x) => x.h.anginMaks), (x) => x.h.anginMaks);
      cari();
    }

    /* Pencarian kota. */
    function cari() {
      const q = $("dt-cari").value.trim().toLowerCase();
      const hasil = q ? semua.filter((r) => r.nama.toLowerCase().includes(q)).slice(0, 24) : [];
      $("dt-hasil-cari").innerHTML = q
        ? (hasil.length ? hasil.map((r) => kartuKota(r, pilih)).join("") : `<div class="dt-kosong">Tidak ada kota bernama "${lnAman(q)}".</div>`)
        : `<div class="dt-kosong">${ikon("travel_explore")} Ketik nama kota atau kabupaten untuk melihat prakiraannya.</div>`;
    }
    $("dt-cari").addEventListener("input", cari);

    /* Tab Peringatan. */
    let saring = 0;
    function gambarWaspada() {
      const n = (t) => ada.filter((x) => x.e.tingkat === t).length;
      $("dt-saring").innerHTML = [[0, "Semua", ada.length], [3, "Awas", n(3)], [2, "Siaga", n(2)], [1, "Waspada", n(1)]].map(([t, kata, j]) =>
        `<button type="button" class="${t ? "lnw-chip--" + t : ""} ${saring === t ? "aktif" : ""}" data-t="${t}">${kata} <b>${j}</b></button>`).join("");
      $("dt-saring").querySelectorAll("button").forEach((b) => b.onclick = () => { saring = +b.dataset.t; gambarWaspada(); });
      const daftar = ada.filter((x) => !saring || x.e.tingkat === saring);
      $("dt-waspada").innerHTML = daftar.length ? daftar.slice(0, 90).map(({ r, e }) => `
        <article class="dt-waspada dt-waspada--${e.tingkat}">
          <header><span class="lnw-chip lnw-chip--${e.tingkat}">${LN_TINGKAT[e.tingkat]}</span>
            <a href="peta.html" data-kota="${r.nama}">${pendek(r.nama)}</a></header>
          <h3>${ikon(e.ikon)}${e.judul}</h3>
          <p class="dt-waspada-jam">${ikon("schedule")}${lnRentangJam(e, r.zona)}</p>
          <p>${e.saran}</p>
        </article>`).join("") + (daftar.length > 90 ? `<div class="dt-kosong">dan ${daftar.length - 90} lainnya, lihat lonceng di peta.</div>` : "")
        : `<div class="dt-kosong">${ikon("verified_user")} Tidak ada potensi cuaca berbahaya pada tingkat ini.</div>`;
    }
    gambarWaspada();

    /* Tab Bandara. */
    $("dt-bandara").innerHTML = bandara.length ? bandara.map((r) => {
      const k = lnIndeksKini(r), now = r.langkah[k], t = now.terbang;
      const strip = r.langkah.slice(k, k + 12).map((l) => l.terbang
        ? `<span class="${l.terbang.kelas}" title="${lnJam(l.lok)} ${r.zona.nama}: ${l.terbang.kode}"><small>${lnJam(l.lok).slice(0, 2)}</small></span>` : "").join("");
      const [nama, kota] = pendek(r.nama).split(", ");
      return `<article class="dt-bandara ${t ? "dt-bandara--" + t.kode.toLowerCase() : ""}">
        <header><div><b>${nama}</b><small>${kota || ""} · ${r.icao}</small></div>
          ${t ? `<span class="lnt-chip ${t.kelas}">${t.kode}</span>` : ""}</header>
        <div class="dt-bandara-kisi">
          <div>${ikon("visibility")}<small>Jarak pandang</small><b>${now.v == null ? "—" : angka(now.v, 1) + " km"}</b></div>
          <div>${ikon("cloud")}<small>Dasar awan</small><b>${lnPlafonKata(now.ceil)}</b></div>
          <div>${ikon("air")}<small>Angin</small><b>${angka(now.w, 0)} kt ${lnArah(now.d)}</b></div>
          <div>${ikon("wind_power")}<small>Hembusan</small><b>${now.g == null ? "—" : angka(now.g, 0) + " kt"}</b></div>
        </div>
        <div class="dt-bandara-strip" aria-label="Kategori 12 jam ke depan">${strip}</div>
        <a class="dt-tautan" href="peta.html" data-kota="${r.nama}">Lihat di peta ${ikon("arrow_forward")}</a>
      </article>`;
    }).join("") : `<div class="dt-kosong">Data bandara muncul sesudah workflow Perbarui data dijalankan lagi.</div>`;

    gambar();
  }).catch(() => {
    const pesan = `<div class="dt-kosong">Prakiraan kota belum tersedia. Jalankan workflow <b>Perbarui data</b>
      supaya berkas <code>titik.json</code> ikut dibuat.</div>`;
    ["dt-stat", "dt-ibukota", "dt-waspada", "dt-peringkat", "dt-bandara"].forEach((id) => $(id).innerHTML = pesan);
    $("dt-kalimat").textContent = "Prakiraan kota belum tersedia.";
  });

  /* ---------- Tab Parameter model, dari catalog.json ---------- */
  const W = 280, H = 64, P = 4;
  function garisKecil(frames) {
    const nilai = frames.map(nilaiBingkai);
    if (frames.length < 2) return `<svg class="ln-garis-kecil" viewBox="0 0 ${W} ${H}" data-tunggal="1"><circle class="ujung" cx="${W / 2}" cy="${H / 2}" r="4"/></svg>`;
    let min = Math.min(...nilai), max = Math.max(...nilai);
    if (max === min) { max += 1; min -= 1; }
    const x = (i) => P + (i * (W - 2 * P)) / (frames.length - 1);
    const y = (v) => H - P - ((v - min) * (H - 2 * P)) / (max - min);
    const jalur = "M" + nilai.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" L");
    const n = frames.length - 1;
    return `<svg class="ln-garis-kecil" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      <path class="isian" d="${jalur} L${x(n).toFixed(1)},${H} L${x(0).toFixed(1)},${H} Z"/><path class="jalur" d="${jalur}" vector-effect="non-scaling-stroke"/>
      <line class="silang" x1="0" x2="0" y1="0" y2="${H}" visibility="hidden" vector-effect="non-scaling-stroke"/>
      <rect x="0" y="0" width="${W}" height="${H}" fill="transparent"/></svg>`;
  }
  function pasangHover(svg, frames, satuan) {
    if (svg.dataset.tunggal) return;
    const nilai = frames.map(nilaiBingkai), silang = svg.querySelector(".silang");
    svg.addEventListener("mousemove", (e) => {
      const r = svg.getBoundingClientRect();
      const rel = ((e.clientX - r.left) / r.width) * W;
      const i = Math.max(0, Math.min(frames.length - 1, Math.round(((rel - P) / (W - 2 * P)) * (frames.length - 1))));
      const cx = P + (i * (W - 2 * P)) / (frames.length - 1);
      silang.setAttribute("x1", cx); silang.setAttribute("x2", cx); silang.setAttribute("visibility", "visible");
      tip.innerHTML = `<b>${angka(nilai[i], 2)} ${satuan}</b><br><span>${wib(frames[i].valid_time, "tanggal")}, ${wib(frames[i].valid_time, "jam")}</span>`;
      tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + "px";
      tip.style.top = (e.clientY - tip.offsetHeight - 12) + "px";
      tip.style.opacity = 1;
    });
    svg.addEventListener("mouseleave", () => { silang.setAttribute("visibility", "hidden"); tip.style.opacity = 0; });
  }

  lnAmbilKatalog().then((kat) => {
    const lapisan = kat.layers || {};
    const kunci = Object.keys(PARAMETER).filter((k) => lapisan[k]);
    const total = kunci.reduce((s, k) => s + lapisan[k].frames.length, 0);
    const [b, s, t, u] = (kat.region && kat.region.bounds) || [];
    const lin = (v) => `${Math.abs(v)}° ${v < 0 ? "LS" : "LU"}`;
    const semuaWaktu = kunci.flatMap((k) => lapisan[k].frames.map((f) => f.valid_time)).sort();
    const akhir = semuaWaktu[semuaWaktu.length - 1];

    $("dt-status").innerHTML = `
      <div><span class="dt-titik"></span><small>Model</small><b>GFS 0,25° · NOAA</b></div>
      <div><small>Run</small><b>${wib(kat.run_time, "tanggal")}, ${wib(kat.run_time, "jam")}</b></div>
      <div><small>Diperbarui</small><b>${sejak(kat.generated_at)}</b></div>
      <div><small>Prakiraan sampai</small><b>${akhir ? wib(akhir, "tanggal") : "—"}</b></div>`;

    $("dt-param").innerHTML = kunci.map((k) => {
      const p = PARAMETER[k], fr = lapisan[k].frames;
      const nilai = fr.map(nilaiBingkai), puncak = Math.max(...nilai), iP = nilai.indexOf(puncak);
      return `<article class="dt-param" data-k="${k}">
        <header><span class="dt-param-ikon" style="background:${WARNA[k] || "var(--ln-aksen)"}">${ikon(p.ikon)}</span>
          <div><b>${p.nama}</b><small>${p.satuan} · ${fr.length > 1 ? fr.length + " langkah" : "harian"}</small></div></header>
        <p>${p.rinci}</p>
        <div class="dt-param-garis">${garisKecil(fr)}</div>
        <footer><div><small>${p.statistik || "Puncak"}</small><b>${angka(puncak, 1)} <i>${p.satuan}</i></b><small>${wib(fr[iP].valid_time, "tanggal")}, ${wib(fr[iP].valid_time, "jam")}</small></div>
          <a class="dt-tautan" href="peta.html#l=${k}">Buka peta ${ikon("arrow_forward")}</a></footer>
      </article>`;
    }).join("");
    document.querySelectorAll(".dt-param").forEach((el) => pasangHover(el.querySelector("svg"), lapisan[el.dataset.k].frames, PARAMETER[el.dataset.k].satuan));

    $("dt-teknis").innerHTML = `
      <div><dt>Run model</dt><dd>${kat.run_time}</dd></div>
      <div><dt>Diproses</dt><dd>${kat.generated_at} oleh GitHub Actions</dd></div>
      <div><dt>Isi</dt><dd>${kunci.length} lapisan, ${total} bingkai</dd></div>
      <div><dt>Wilayah</dt><dd>${b != null ? `${b}°–${t}° BT, ${lin(s)} sampai ${lin(u)}` : "—"}</dd></div>
      <div><dt>Berkas</dt><dd><a href="${LN_DATA}catalog.json" target="_blank" rel="noopener">catalog.json</a> ·
        <a href="${LN_DATA}titik.json" target="_blank" rel="noopener">titik.json</a></dd></div>`;
  }).catch(() => {
    $("dt-status").innerHTML = `<div><small>Status</small><b>Belum ada data</b></div>`;
    $("dt-param").innerHTML = `<div class="dt-kosong">Belum ada data. Jalankan <code>python3 -m backend.pipeline.run</code> dari akar repo.</div>`;
  });
})();
