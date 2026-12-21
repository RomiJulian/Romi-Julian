/* =====================================================================
   BAHASA PETA, ID DAN EN
   Tombol ID/EN di peta. Teks peta ditulis dalam bahasa Indonesia di banyak
   tempat (app.js, prakiraan.js, situs.js), sebagian disusun saat berjalan.
   Daripada menulis ulang semuanya, berkas ini MENERJEMAHKAN TEKS YANG
   TAMPIL: setiap simpul teks dan atribut (title, placeholder, aria-label,
   data-tip) dicocokkan ke kamus, lalu ke pola kalimat. Teks aslinya
   disimpan, jadi kembali ke ID tinggal memulihkannya.

   Kalimat yang dirakit kode (ringkasan hari, peringatan, titik panas)
   ditangani LN_POLA. Kalau kalimat sumbernya diubah, polanya wajib ikut
   diubah, kalau tidak kalimat itu tetap tampil dalam bahasa Indonesia.

   Nama kota dan kabupaten tidak diterjemahkan.
   Semua nama global berawalan ln/LN_ supaya tidak bentrok dengan app.js.
   ===================================================================== */
const LN_BAHASA_KUNCI = "ln-bahasa";
let lnBahasa = localStorage.getItem(LN_BAHASA_KUNCI) === "en" ? "en" : "id";

const LN_KAMUS = {
  // Menu dan alat
  "Beranda": "Home", "Peta": "Map", "Data": "Data", "Tentang": "About", "Penerbangan": "Aviation",
  "Menu utama": "Main menu", "Layar penuh": "Fullscreen", "Perbesar": "Zoom in", "Perkecil": "Zoom out",
  "Cari": "Search", "Cari kota / kabupaten": "Search city / regency",
  "Cari kota atau kabupaten": "Search city or regency",
  "Cari kota atau kabupaten, mis. Bandar Lampung": "Search a city or regency, e.g. Bandar Lampung",
  "Tak ada hasil": "No results", "Segera": "Coming soon", "Tutup": "Close", "Play/Pause": "Play/Pause",
  "Sembunyikan panel": "Hide panel", "Tampilkan lagi panel titik": "Show the point panel again",
  "Panel titik": "Point panel", "Prakiraan kota": "City forecast", "Lokasi saya": "My location",
  "Lokasi saya (GPS)": "My location (GPS)", "Lokasi GPS": "GPS location", "Kembali ke kota": "Back to city",
  "Buka panel prakiraan": "Open the forecast panel", "Perkecil panel supaya peta lega": "Shrink the panel to see more map",
  "Jadikan kota bawaan": "Set as default city", "Memuat data model...": "Loading model data...",
  "Memuat prakiraan kota…": "Loading city forecast…", "Klik untuk memperkecil atau memperbesar legenda": "Click to collapse or expand the legend",
  "Waktu inisiasi model GFS terakhir": "Latest GFS model initialisation time",
  "Belum ada pembaruan dari GitHub Actions dalam 24 jam terakhir": "No update from GitHub Actions in the last 24 hours",
  "Prakiraan cuaca GFS untuk Indonesia": "GFS weather forecast for Indonesia",
  "Institut Teknologi Sumatera": "Institut Teknologi Sumatera (ITERA)",
  "Data: NOAA/NCEP GFS, domain publik.": "Data: NOAA/NCEP GFS, public domain.", "Peta dasar © Esri": "Basemap © Esri",
  "Model": "Model", "MODEL": "MODEL", "KNOTS": "KNOTS",

  // Menu parameter
  "Parameter": "Parameter", "Menu parameter": "Parameter menu", "Parameter cuaca": "Weather parameters",
  "Pilih parameter": "Choose a parameter", "Cari parameter": "Search parameters", "Ganti parameter": "Change parameter",
  "Cuaca": "Weather", "Badai": "Storms", "Kualitas udara": "Air quality", "Kebakaran": "Fire",
  "Titik Panas": "Hotspots", "Titik panas": "Hotspot", "Satelit, 48 jam": "Satellite, 48 h",
  "Sembunyikan titik panas": "Hide hotspots",
  "Prakiraan CAMS (Copernicus) lewat Open-Meteo, wilayah Indonesia.": "CAMS forecast (Copernicus) via Open-Meteo, Indonesia region.",
  "Titik panas: deteksi satelit NASA FIRMS 48 jam terakhir, bisa dinyalakan bersama lapisan lain.":
    "Hotspots: NASA FIRMS satellite detections from the last 48 hours, can be shown together with other layers.",
  "Data titik panas belum tersedia. Jalankan workflow Perbarui data.": "Hotspot data is not available yet. Run the Perbarui data workflow.",

  // Nama parameter
  "Angin": "Wind", "Angin 10 m": "Wind 10 m", "Hujan": "Rain", "Akum. Hujan 24J": "24h Rain Total",
  "Akumulasi Hujan 24 Jam": "24-Hour Rain Total", "Suhu": "Temperature", "Suhu 2 m": "Temperature 2 m",
  "Kelembapan": "Humidity", "Awan": "Cloud", "Tutupan Awan": "Cloud Cover", "Tekanan": "Pressure",
  "Tekanan Muka Laut": "Sea-Level Pressure", "Hembusan": "Gusts", "Hembusan Angin": "Wind Gusts",
  "Jarak Pandang": "Visibility", "Jarak pandang": "Visibility", "Plafon Awan": "Cloud Ceiling", "Ketinggian Dasar Awan": "Cloud Base Height", "Ketinggian dasar awan": "Cloud base height", "Dasar awan": "Cloud base", "Ketinggian dasar awan, penerbangan": "Cloud base height, aviation", "Dasar awan tertinggi": "Highest cloud base",
  "Plafon awan": "Cloud ceiling", "Cuaca Kebakaran": "Fire Weather", "Indeks cuaca kebakaran (FFWI)": "Fire weather index (FFWI)",
  "Indeks cuaca kebakaran Fosberg": "Fosberg fire weather index",
  "Convective Available Potential Energy, bahan bakar badai": "Convective Available Potential Energy, storm fuel",
  "Convective Inhibition, penahan naiknya udara": "Convective Inhibition, the lid that stops air rising",
  "Hembusan angin, penerbangan": "Wind gusts, aviation", "Jarak pandang, penerbangan": "Visibility, aviation",
  "Plafon awan, penerbangan": "Cloud ceiling, aviation", "Partikel halus PM2.5": "Fine particles PM2.5",
  "Partikel kasar PM10": "Coarse particles PM10", "Sulfur dioksida": "Sulphur dioxide", "Karbon monoksida": "Carbon monoxide",
  "Nitrogen dioksida": "Nitrogen dioxide", "Ozon permukaan": "Surface ozone", "Karbon dioksida": "Carbon dioxide",
  "VOC, penanda formaldehida": "VOC, formaldehyde tracer", "Indeks cuaca kebakaran Fosberg ": "Fosberg fire weather index",

  // Keterangan parameter (title)
  "Arah dan kecepatan angin 10 meter di atas permukaan.": "Wind direction and speed 10 metres above the surface.",
  "Laju hujan sesaat di permukaan.": "Instantaneous rain rate at the surface.",
  "Total hujan dalam satu hari penuh (UTC).": "Total rain over one full day (UTC).",
  "Suhu udara 2 meter di atas permukaan.": "Air temperature 2 metres above the surface.",
  "Kelembapan relatif udara 2 meter.": "Relative humidity at 2 metres.",
  "Persentase langit yang tertutup awan.": "Percentage of the sky covered by cloud.",
  "Tekanan udara yang direduksi ke muka laut.": "Air pressure reduced to sea level.",
  "Energi labil, bahan bakar awan badai.": "Instability energy, the fuel of storm clouds.",
  "Lapisan penahan yang menghambat udara naik.": "A stable layer that holds rising air back.",
  "Hembusan angin terkuat sesaat di permukaan, penting untuk lepas landas dan mendarat.": "Strongest momentary surface gust, important for take-off and landing.",
  "Seberapa jauh benda masih terlihat di permukaan. Turun karena hujan, kabut, atau asap.": "How far objects can still be seen at the surface. Drops with rain, fog, or smoke.",
  "Tinggi dasar awan terendah yang menutup langit, batas terbang visual.": "Height of the lowest cloud base covering the sky, the limit for visual flight.",
  "Partikel halus di bawah 2,5 mikron, masuk sampai paru paru. Polutan utama asap kebakaran.": "Fine particles below 2.5 microns that reach deep into the lungs. The main pollutant in wildfire smoke.",
  "Partikel kasar di bawah 10 mikron: debu, asap, abu.": "Coarse particles below 10 microns: dust, smoke, ash.",
  "Sulfur dioksida dari PLTU batu bara, smelter, kapal, dan gunung api.": "Sulphur dioxide from coal power plants, smelters, ships, and volcanoes.",
  "Karbon monoksida dari pembakaran tidak sempurna, kendaraan dan kebakaran lahan.": "Carbon monoxide from incomplete burning, vehicles, and land fires.",
  "Nitrogen dioksida dari kendaraan bermotor dan industri, tinggi di kota besar.": "Nitrogen dioxide from vehicles and industry, high in big cities.",
  "Ozon permukaan, terbentuk dari polutan lain di bawah sinar matahari, puncak siang hari.": "Surface ozone, formed from other pollutants in sunlight, peaking at midday.",
  "Karbon dioksida, gas rumah kaca utama. Latar global sekitar 425 ppm.": "Carbon dioxide, the main greenhouse gas. Global background about 425 ppm.",
  "Formaldehida, penanda senyawa organik mudah menguap (VOC) dari vegetasi, asap, dan industri.": "Formaldehyde, a tracer of volatile organic compounds (VOC) from vegetation, smoke, and industry.",
  "Indeks cuaca kebakaran Fosberg: seberapa mendukung cuaca untuk api menyala dan menjalar.": "Fosberg fire weather index: how much the weather helps fires start and spread.",

  // Kondisi dan kategori
  "Tidak hujan": "No rain", "Gerimis": "Drizzle", "Hujan ringan": "Light rain", "Hujan sedang": "Moderate rain",
  "Hujan lebat": "Heavy rain", "Hujan sangat lebat": "Very heavy rain", "Hujan ekstrem": "Extreme rain",
  "Hujan disertai petir": "Rain with thunder", "Cerah": "Clear", "Cerah berawan": "Partly cloudy",
  "Berawan": "Cloudy", "Mendung": "Overcast", "Hari ini": "Today", "Terasa": "Feels like", "Jam": "Hour",
  "Tenang": "Calm", "Sangat lemah": "Very light", "Lemah": "Light", "Sepoi": "Gentle", "Sedang": "Moderate",
  "Segar": "Fresh", "Kencang": "Strong", "Sangat kencang": "Very strong",
  "Rendah": "Low", "Tinggi": "High", "Sangat tinggi": "Very high", "Ekstrem": "Extreme",
  "rendah": "low", "sedang": "moderate", "tinggi": "high", "sangat tinggi": "very high", "ekstrem": "extreme",
  "Baik": "Good", "Tidak sehat": "Unhealthy", "Sangat tidak sehat": "Very unhealthy", "Berbahaya": "Hazardous",
  "Tidak tertutup": "No ceiling",
  "Udara bersih, aman untuk kegiatan di luar.": "Clean air, safe for outdoor activities.",
  "Masih dapat diterima. Orang yang sangat sensitif sebaiknya mengurangi kegiatan berat di luar.": "Acceptable. Very sensitive people should reduce heavy outdoor activity.",
  "Kelompok sensitif (anak, lansia, penderita asma dan jantung) kurangi kegiatan di luar dan pakai masker.": "Sensitive groups (children, the elderly, people with asthma or heart disease) should reduce outdoor activity and wear a mask.",
  "Semua orang kurangi kegiatan di luar, pakai masker N95, tutup jendela.": "Everyone should reduce outdoor activity, wear an N95 mask, and close windows.",
  "Hindari keluar rumah. Ikuti arahan pemerintah daerah.": "Avoid going outside. Follow local government instructions.",
  "Kualitas udara (ISPU)": "Air quality (ISPU index)",

  // Penerbangan
  "Briefing bandara": "Airport briefing",
  "Kondisi penerbangan": "Flight conditions", "Kategori penerbangan per jam": "Flight category by hour",
  "Baik untuk terbang visual.": "Good for visual flight.", "Marginal, terbang visual dengan hati hati.": "Marginal, fly visually with care.",
  "Buruk, wajib terbang instrumen.": "Poor, instrument flight required.",
  "Sangat buruk, hanya instrumen dengan batas rendah.": "Very poor, instruments only with low minimums.",
  "VFR baik · MVFR marginal · IFR buruk · LIFR sangat buruk. Turunan dari jarak pandang dan plafon GFS, bukan METAR atau TAF resmi.":
    "VFR good · MVFR marginal · IFR poor · LIFR very poor. Derived from GFS visibility and ceiling, not an official METAR or TAF.",
  "Plafon, ft": "Ceiling, ft", "Dasar awan, ft": "Cloud base, ft",
  "VFR baik · MVFR marginal · IFR buruk · LIFR sangat buruk. Turunan dari jarak pandang dan ketinggian dasar awan GFS, bukan METAR atau TAF resmi.":
    "VFR good · MVFR marginal · IFR poor · LIFR very poor. Derived from GFS visibility and cloud base height, not an official METAR or TAF.",

  // Peringatan dini
  "Peringatan dini": "Early warning", "Peringatan dini 48 jam ke depan": "Early warning for the next 48 hours",
  "Peringatan dini · 48 jam ke depan": "Early warning · next 48 hours",
  "Waspada": "Advisory", "Siaga": "Watch", "Awas": "Warning", "Semua": "All",
  "Tidak ada peringatan dini": "No early warnings", "Tidak ada peringatan.": "No warnings.",
  "untuk 48 jam ke depan di titik ini.": "for the next 48 hours at this point.",
  "Alarm untuk lokasiku": "Alarm for my location",
  "Bunyi dan notifikasi bila ada Siaga atau Awas di lokasimu dalam 12 jam. Bekerja selama situs ini terbuka.":
    "Sound and notification if there is a Watch or Warning at your location within 12 hours. Works while this site is open.",
  "Dihitung dari prakiraan GFS dengan ambang umum, bukan peringatan resmi. Untuk keputusan keselamatan selalu ikuti BMKG dan BPBD setempat.":
    "Computed from the GFS forecast with general thresholds, not an official warning. For safety decisions always follow BMKG and the local disaster agency (BPBD).",
  "Hujan ekstrem ": "Extreme rain", "Angin badai": "Storm-force wind", "Angin kencang": "Strong wind",
  "Angin sangat kencang": "Very strong wind", "Badai petir": "Thunderstorm", "Panas ekstrem": "Extreme heat",
  "Potensi siklon tropis": "Possible tropical cyclone", "Jarak pandang sangat pendek": "Very low visibility",
  "Potensi banjir dan longsor": "Possible floods and landslides", "Hujan lebat seharian": "Heavy rain all day",
  "Waspada hujan lebat": "Heavy rain advisory", "Waspada angin kencang": "Strong wind advisory", "Potensi badai petir": "Possible thunderstorms",
  "Hindari bantaran sungai, lereng curam, dan genangan. Bersihkan saluran air dan siapkan rencana mengungsi bila tinggal di daerah rawan banjir atau longsor.":
    "Stay away from riverbanks, steep slopes, and flooded areas. Clear drains and prepare an evacuation plan if you live in a flood or landslide-prone area.",
  "Akumulasi hujan sehari tinggi. Waspadai banjir, banjir bandang, dan tanah longsor, terutama di hilir sungai dan lereng.":
    "High daily rainfall. Watch for floods, flash floods, and landslides, especially downstream and on slopes.",
  "Amankan benda yang mudah terbang, jauhi pohon besar, baliho, dan bangunan rapuh. Nelayan dan kapal kecil sebaiknya tidak melaut.":
    "Secure loose objects, keep away from large trees, billboards, and weak buildings. Fishermen and small boats should stay ashore.",
  "Hindari tempat terbuka, jangan berteduh di bawah pohon, dan cabut peralatan listrik saat petir.":
    "Avoid open areas, do not shelter under trees, and unplug electrical devices during lightning.",
  "Minum air cukup, hindari aktivitas berat di luar pukul 10.00 sampai 16.00, lindungi anak dan lansia.":
    "Drink enough water, avoid heavy outdoor activity between 10:00 and 16:00, and protect children and the elderly.",
  "Tekanan rendah dengan angin kencang, tanda bibit atau siklon tropis. Pantau informasi resmi BMKG dan siapkan rencana evakuasi.":
    "Low pressure with strong wind, a sign of a developing or active tropical cyclone. Follow official BMKG information and prepare an evacuation plan.",
  "Kabut tebal, jarak pandang di bawah 200 m, berbahaya untuk berkendara, pelayaran, dan penerbangan. Nyalakan lampu dan kurangi kecepatan.":
    "Thick fog, visibility below 200 m, dangerous for driving, shipping, and flying. Turn on your lights and slow down.",

  // Kebakaran dan udara
  "Tidak ada titik panas satelit dalam 50 km selama 48 jam terakhir.": "No satellite hotspots within 50 km in the last 48 hours.",
  "Nyalakan": "Turn on", "di menu parameter untuk melihat api yang terdeteksi satelit di sekitar sini.": "in the parameter menu to see fires detected by satellite near here.",
  "dari 100: potensi api menyala dan menjalar dari cuaca saat ini": "out of 100: the weather's current potential for fires to start and spread is",
  "Prakiraan CAMS (Copernicus/ECMWF) lewat Open-Meteo, jam yang sama dengan peta. ISPU dihitung dari konsentrasi sesaat, ISPU resmi KLHK memakai rata rata 24 jam. VOC diwakili formaldehida (HCHO).":
    "CAMS forecast (Copernicus/ECMWF) via Open-Meteo, same hour as the map. The ISPU index here uses instantaneous concentrations; the official KLHK ISPU uses 24-hour averages. VOC is represented by formaldehyde (HCHO).",

  // Panel kota, tabel
  "Cara membaca angka ini": "How to read these numbers", "Hujan per jam (BMKG)": "Hourly rain (BMKG)",
  "Hujan sehari (BMKG)": "Daily rain (BMKG)", "Batasnya": "Limitations", "· klik untuk lihat di peta": "· click to view on the map",
  "Gerimis <1 · ringan 1–5 · sedang 5–10 · lebat 10–20 · sangat lebat >20 mm/jam.": "Drizzle <1 · light 1–5 · moderate 5–10 · heavy 10–20 · very heavy >20 mm/h.",
  "Ringan 0,5–20 · sedang 20–50 · lebat 50–100 · sangat lebat 100–150 · ekstrem >150 mm. Jumlah tetes biru di kolom hari mengikuti tingkat ini.":
    "Light 0.5–20 · moderate 20–50 · heavy 50–100 · very heavy 100–150 · extreme >150 mm. The number of blue drops in each day column follows these levels.",
  "Waspada, Siaga, Awas, dari ambang hujan per jam (10/20/50 mm), hujan sehari (50/100/150 mm), angin atau hembusan (25/34/48 knot), badai petir (CAPE dan hujan), panas (indeks panas 41/46/54 °C), siklon (tekanan ≤1000 hPa dengan angin ≥34 knot), dan jarak pandang (<1 km). Ini ambang umum, bukan peringatan resmi.":
    "Advisory, Watch, Warning, from thresholds for hourly rain (10/20/50 mm), daily rain (50/100/150 mm), wind or gusts (25/34/48 knots), thunderstorms (CAPE and rain), heat (heat index 41/46/54 °C), cyclones (pressure ≤1000 hPa with wind ≥34 knots), and visibility (<1 km). These are general thresholds, not official warnings.",
  "Indeks panas: suhu udara ditambah efek kelembapan. Di atas 41 °C tubuh mulai sulit mendinginkan diri.":
    "Heat index: air temperature plus the effect of humidity. Above 41 °C the body starts to struggle to cool itself.",
  "Dalam knot (1 kt ≈ 1,85 km/jam), arah adalah asal datangnya angin. Panah menunjuk ke mana angin bertiup.":
    "In knots (1 kt ≈ 1.85 km/h); direction is where the wind comes from. The arrow points where the wind blows to.",
  "Baik 0–50 · Sedang 51–100 · Tidak sehat 101–200 · Sangat tidak sehat 201–300 · Berbahaya >300, mengikuti PermenLHK 14/2020. Angka di panel dari konsentrasi per jam, jadi perkiraan, bukan ISPU resmi.":
    "Good 0–50 · Moderate 51–100 · Unhealthy 101–200 · Very unhealthy 201–300 · Hazardous >300, following PermenLHK 14/2020. Panel values come from hourly concentrations, so they are estimates, not the official ISPU.",
  "Cuaca kebakaran (FFWI)": "Fire weather (FFWI)",
  "Indeks Fosberg 0–100 dari suhu, kelembapan, dan angin: rendah <15 · sedang 15–30 · tinggi 30–50 · sangat tinggi 50–70 · ekstrem >70. Ini potensi dari cuaca, bukan api yang sedang terjadi.":
    "Fosberg index 0–100 from temperature, humidity, and wind: low <15 · moderate 15–30 · high 30–50 · very high 50–70 · extreme >70. This is the weather's potential, not an actual fire.",
  "Angka diambil dari sel kisi 0,25° (±28 km) yang memuat posisimu, jadi mewakili daerah sekitar, bukan titik persis.":
    "Values come from the 0.25° (±28 km) grid cell containing your position, so they represent the surrounding area, not the exact spot.",
  "GFS adalah model global. Hujan lokal yang singkat bisa terlewat, dan suhunya cenderung lebih rendah dari termometer di kota. Untuk peringatan resmi selalu rujuk BMKG (bmkg.go.id).":
    "GFS is a global model. Short local showers can be missed, and its temperatures tend to be lower than city thermometers. For official warnings always refer to BMKG (bmkg.go.id).",
  "Berawan tanpa hujan berarti.": "Cloudy with no significant rain.",
  "Umumnya cerah sampai berawan, tanpa hujan berarti.": "Mostly clear to cloudy, no significant rain.",
  "Udara cukup labil, hujan bisa disertai petir dan angin kencang sesaat.": "The air is fairly unstable; rain may come with thunder and brief strong winds.",
  "Prakiraan kota belum tersedia.": "City forecast not available yet.", "Jalankan workflow": "Run the workflow",
  "sekali lagi supaya berkas": "once more so that the file", "ikut dibuat.": "is also created.",
  "Browser ini tidak mendukung GPS": "This browser does not support GPS",
  "Izin lokasi ditolak. Izinkan lokasi di pengaturan browser": "Location permission denied. Allow location in your browser settings",
  "Lokasi tidak bisa didapat, coba lagi": "Could not get your location, try again",
  "Alarm aktif. Saat ini tidak ada Siaga atau Awas di lokasimu dalam 12 jam": "Alarm on. There is currently no Watch or Warning at your location within 12 hours",
  "Link disalin": "Link copied",

  // Label peta
  "Kamboja": "Cambodia", "Tiongkok": "China", "Filipina": "Philippines", "Papua Nugini": "Papua New Guinea",
  "Samudra Hindia": "Indian Ocean", "Samudra Pasifik": "Pacific Ocean", "Laut Arab": "Arabian Sea",
  "Teluk Benggala": "Bay of Bengal", "Laut Andaman": "Andaman Sea", "Laut Cina Selatan": "South China Sea",
  "Laut Jawa": "Java Sea", "Laut Sulawesi": "Celebes Sea", "Laut Banda": "Banda Sea", "Laut Timor": "Timor Sea",
  "Laut Arafura": "Arafura Sea", "Laut Filipina": "Philippine Sea",
  "Kota": "City", "Kabupaten": "Regency",
  "mm/jam": "mm/h", "mm/j": "mm/h", "mm/hari": "mm/day", "knot": "knots",
};

const LN_HARI_EN = { Min: "Sun", Sen: "Mon", Sel: "Tue", Rab: "Wed", Kam: "Thu", Jum: "Fri", Sab: "Sat" };
const LN_HARI_PANJANG_EN = { Minggu: "Sunday", Senin: "Monday", Selasa: "Tuesday", Rabu: "Wednesday", Kamis: "Thursday", Jumat: "Friday", Sabtu: "Saturday" };
const LN_BULAN_EN = { Mei: "May", Agu: "Aug", Okt: "Oct", Des: "Dec" };
const LN_ARAH_EN = { "utara": "north", "timur laut": "northeast", "timur": "east", "tenggara": "southeast",
  "selatan": "south", "barat daya": "southwest", "barat": "west", "barat laut": "northwest" };
const LN_ZONA = "(WIB|WITA|WIT)";

/* Angka gaya Indonesia ke gaya Inggris: 1,3 jadi 1.3, 1.434 jadi 1,434. */
const lnAngkaEn = (s) => String(s).replace(/(\d)\.(\d{3})(?!\d)/g, "$1\u0000$2").replace(/(\d),(\d)/g, "$1.$2").replace(/\u0000/g, ",");
/* Hari, bulan, dan jam 07.00 ke bentuk Inggris. */
function lnTanggalEn(s) {
  return s
    .replace(/\b(Minggu|Senin|Selasa|Rabu|Kamis|Jumat|Sabtu)\b/g, (m) => LN_HARI_PANJANG_EN[m])
    .replace(/\b(Min|Sen|Sel|Rab|Kam|Jum|Sab)\b/g, (m) => LN_HARI_EN[m])
    .replace(/\b(Mei|Agu|Okt|Des)\b/g, (m) => LN_BULAN_EN[m])
    .replace(/\b([01]\d|2[0-3])\.([0-5]\d)\b/g, "$1:$2");
}
const lnArahEn = (s) => LN_ARAH_EN[s] || s;
const lnSejakEn = (s) => s === "baru saja" ? "just now"
  : s.replace(/^(\d+) menit lalu$/, "$1 min ago").replace(/^(\d+) jam lalu$/, "$1 h ago").replace(/^(\d+) hari lalu$/, (m, n) => n + (n === "1" ? " day ago" : " days ago"));
const lnKataEn = (s) => LN_KAMUS[s] || LN_KAMUS[s.charAt(0).toUpperCase() + s.slice(1)]?.toLowerCase() || s;
const lnSatuanEn = (u) => ({ "mm/j": "mm/h", "mm/jam": "mm/h", "mm/hari": "mm/day", knot: "knots" }[u] || u);

/* Pola kalimat yang dirakit kode. Urutannya penting, yang paling khusus dulu. */
const LN_POLA = [
  [/^(.+), (knot|km|ft|mm|mm\/jam|mm\/hari|°C|%|hPa|J\/kg|ppm|µg\/m³)$/, (m) => lnKataEn(m[1]) + ", " + lnSatuanEn(m[2])],
  [/^Parameter : (.+)$/, (m) => "Parameter: " + lnKataEn(m[1])],
  [/^Last update : (.+)$/, (m) => "Last update: " + lnTanggalEn(m[1])],
  [/^ARSIP : (.+)$/, (m) => "ARCHIVE: " + lnTanggalEn(m[1])],
  [/^([\d.,]+) (mm\/j|mm\/jam|mm\/hari|mm|kt|km|ft|knot|hPa|°C|J\/kg|ppm)$/, (m) => lnAngkaEn(m[1]) + " " + lnSatuanEn(m[2])],
  [/^([\d.,]+) titik panas, 48 jam$/, (m) => lnAngkaEn(m[1]) + " hotspots, 48 h"],
  [/^48 jam ke depan · ([\d.]+) lokasi$/, (m) => "Next 48 hours · " + lnAngkaEn(m[1]) + " locations"],
  [/^(Semua|Waspada|Siaga|Awas) (\d+)$/, (m) => LN_KAMUS[m[1]] + " " + m[2]],
  [/^(Keyakinan tinggi|Nominal|Rendah) (\d+)$/, (m) => ({ "Keyakinan tinggi": "High confidence", Nominal: "Nominal", Rendah: "Low" }[m[1]]) + " " + m[2]],
  [new RegExp(`^(\\d\\d\\.\\d\\d) ${LN_ZONA}: (\\w+)$`), (m) => lnTanggalEn(m[1]) + " " + m[2] + ": " + m[3]],
  [new RegExp(`^Tampilkan (\\d\\d\\.\\d\\d) ${LN_ZONA} di peta$`), (m) => "Show " + lnTanggalEn(m[1]) + " " + m[2] + " on the map"],
  [/^Tingkat hujan (\d) dari 5$/, (m) => "Rain level " + m[1] + " of 5"],
  [/^Masuk sebagai (.+)$/, (m) => "Signed in as " + m[1]],
  [/^(Minggu|Senin|Selasa|Rabu|Kamis|Jumat|Sabtu): (.+), hujan ([\d.,]+) mm( \(data sebagian hari\))?$/,
    (m) => LN_HARI_PANJANG_EN[m[1]] + ": " + lnKataEn(m[2]) + ", rain " + lnAngkaEn(m[3]) + " mm" + (m[4] ? " (partial day)" : "")],
  [/^(Waspada|Siaga|Awas): (.+), (.+)$/, (m) => LN_KAMUS[m[1]] + ": " + m[2] + ", " + lnKataEn(m[3])],
  [/^(.+?) · (-?[\d.]+°, -?[\d.]+°) · (WIB|WITA|WIT)$/, (m) => lnJenisEn(m[1]) + " · " + m[2] + " · " + m[3]],
  [/^Bandara terdekat: (.+) \((\w{4})\), ([\d.,]+) km\.$/, (m) => `Nearest airport: ${m[1]} (${m[2]}), ${lnAngkaEn(m[3])} km.`],
  [new RegExp(`^Prakiraan pukul (\\d\\d\\.\\d\\d) ${LN_ZONA}, (.+)$`), (m) => "Forecast for " + lnTanggalEn(m[1]) + " " + m[2] + ", " + lnTanggalEn(m[3])],
  [new RegExp(`^Puncak sekitar (\\d\\d\\.\\d\\d) ${LN_ZONA}, ([\\d.,]+) (\\S+)\\. (.+)$`),
    (m) => `Peak around ${lnTanggalEn(m[1])} ${m[2]}, ${lnAngkaEn(m[3])} ${lnSatuanEn(m[4])}. ${lnKataEn(m[5])}`],
  [/^ISPU (\d+) · (.+)$/, (m) => "ISPU " + m[1] + " · " + lnKataEn(m[2])],
  [/^Penentu: (.+)\.$/, (m) => "Main pollutant: " + m[1] + "."],
  [/^Cuaca (Rendah|Sedang|Tinggi|Sangat tinggi|Ekstrem)$/, (m) => "Fire weather " + lnKataEn(m[1]).toLowerCase()],
  [/^NASA FIRMS · diperbarui (.+?)\. Titik panas bukan selalu kebakaran hutan, bisa juga api industri atau pembakaran lahan\.$/,
    (m) => `NASA FIRMS · updated ${lnSejakEn(m[1])}. A hotspot is not always a forest fire; it can also be an industrial fire or land clearing.`],
  [/^GFS NOAA · run (.+) · diperbarui (.+)$/, (m) => "GFS NOAA · run " + lnTanggalEn(m[1]) + " · updated " + lnSejakEn(m[2])],
  [/^([\d.,]+) km dari (.+)$/, (m) => lnAngkaEn(m[1]) + " km from " + m[2]],
  [/^dan (\d+) lainnya$/, (m) => "and " + m[1] + " more"],
  [/^Per (3 )?jam, waktu (WIB|WITA|WIT)$/, (m) => (m[1] ? "Every 3 hours" : "Hourly") + ", " + m[2] + " time"],
  [/^dari (utara|timur laut|timur|tenggara|selatan|barat daya|barat|barat laut)(?: · (.+))?$/,
    (m) => "from the " + lnArahEn(m[1]) + (m[2] ? " · " + lnKataEn(m[2]).toLowerCase() : "")],
  [/^· (Lembap|Hujan)$/, (m) => "· " + (m[1] === "Lembap" ? "Humidity" : "Rain")],
  [/^(.+), keyakinan (tinggi|nominal|rendah)$/, (m) => m[1] + ", " + lnKataEn(m[2] === "nominal" ? "nominal" : m[2]) + " confidence"],
  [/^Daya radiasi api ([\d.,]+) MW$/, (m) => "Fire radiative power " + lnAngkaEn(m[1]) + " MW"],
  [/^(.+ (?:WIB|WITA|WIT)) \((kurang dari 1 jam|\d+ jam) lalu, (siang|malam)\)$/,
    (m) => `${lnTanggalEn(m[1])} (${m[2] === "kurang dari 1 jam" ? "less than 1 hour" : m[2].replace(" jam", " h")} ago, ${m[3] === "siang" ? "daytime" : "night"})`],
  [/^titik panas satelit dalam 50 km selama 48 jam terakhir, terdekat ([\d.,]+) km \((\w*)\)\.$/,
    (m) => `satellite hotspots within 50 km in the last 48 hours, nearest ${lnAngkaEn(m[1])} km (${lnKataEn(m[2])} confidence).`],
  [/^Alarm menyala untuk (.+)$/, (m) => "Alarm on for " + (m[1] === "lokasi GPS-mu" ? "your GPS location" : m[1])],
  [/^Memakai data (.+), titik GPS di luar jangkauan data$/, (m) => "Using data for " + m[1] + ", GPS point is outside the data range"],
  [/^GPS ± ([\d.,]+) m$/, (m) => "GPS ± " + lnAngkaEn(m[1]) + " m"],
  [/^Bandara (\w{4})$/, (m) => "Airport " + m[1]],
  // Kalimat ringkasan hari, lnKalimatHari() di situs.js.
  [new RegExp(`^(.+) diperkirakan mulai sekitar pukul (\\d\\d\\.\\d\\d) ${LN_ZONA}, paling deras sekitar (\\d\\d\\.\\d\\d) ${LN_ZONA} \\(([\\d.,]+) mm/jam, (.+)\\)\\.$`),
    (m) => `${lnKataEn(m[1])} expected to start around ${lnTanggalEn(m[2])} ${m[3]}, heaviest around ${lnTanggalEn(m[4])} ${m[5]} (${lnAngkaEn(m[6])} mm/h, ${lnKataEn(m[7]).toLowerCase()}).`],
  [/^Total ([\d.,]+) mm dalam sehari\.$/, (m) => lnAngkaEn(m[1]) + " mm in total for the day."],
  [/^Suhu (\d+)–(\d+) °C(?:, terasa hingga (\d+) °C karena lembap)?\.$/,
    (m) => `Temperature ${m[1]}–${m[2]} °C${m[3] ? `, feels like up to ${m[3]} °C because of humidity` : ""}.`],
  [/^Angin (.+), paling kencang (\d+) knot dari arah (.+)\.$/,
    (m) => `Wind ${lnKataEn(m[1]).toLowerCase()}, strongest ${m[2]} knot${m[2] === "1" ? "" : "s"} from the ${lnArahEn(m[3])}.`],
  // Ringkasan peringatan: "Hujan lebat, Sel 22 07.00–10.00 WIB".
  [/^(.+?), ((?:Min|Sen|Sel|Rab|Kam|Jum|Sab) \d+ .+ (?:WIB|WITA|WIT))$/, (m) => lnKataEn(m[1]) + ", " + lnTanggalEn(m[2])],
];
function lnJenisEn(s) {
  if (/^Bandara \w{4}$/.test(s)) return "Airport " + s.slice(8);
  if (/^GPS ± /.test(s)) return lnAngkaEn(s);
  return LN_KAMUS[s] || s;
}

/* Satu teks Indonesia ke Inggris. Teks yang tidak dikenali dikembalikan apa
   adanya, kecuali yang memuat tanggal atau jam. */
function lnKeInggris(teks) {
  const t = teks.replace(/\s+/g, " ").trim();
  if (!t) return teks;
  let hasil = LN_KAMUS[t];
  if (hasil == null) for (const [pola, fn] of LN_POLA) { const m = t.match(pola); if (m) { hasil = fn(m); break; } }
  if (hasil == null && t.length > 60 && /\. \S/.test(t)) {
    // Paragraf berkalimat banyak, diterjemahkan per kalimat.
    const bag = t.split(/(?<=\.)\s+(?=[A-Z])/);
    const alih = bag.map((k) => lnKeInggris(k));
    if (alih.some((a, i) => a !== bag[i])) hasil = alih.join(" ");
  }
  if (hasil == null && LN_HARI_EN[t]) hasil = LN_HARI_EN[t];
  if (hasil == null && /\d/.test(t)) { const x = lnTanggalEn(t); if (x !== t) hasil = x; }
  if (hasil == null) return teks;
  const awal = teks.match(/^\s*/)[0], akhir = teks.match(/\s*$/)[0];
  return awal + hasil + akhir;
}

/* ---------- penerapan ke halaman ---------- */
const LN_ATRIBUT = ["title", "placeholder", "aria-label", "data-tip", "alt"];
const lnAsliTeks = new WeakMap();   // simpul teks -> { asli, en }
const lnAsliAtr = new WeakMap();    // elemen -> { [atribut]: { asli, en } }
let lnPengamat = null;

function lnLewati(el) {
  return !el || el.closest('script, style, .material-symbols-outlined, input, textarea, .search-item, [data-situs="nama"]');
}
function lnAlihSimpul(n) {
  if (lnLewati(n.parentElement)) return;
  const rek = lnAsliTeks.get(n);
  const kini = n.nodeValue;
  if (lnBahasa === "en") {
    if (rek && kini === rek.en) return;              // sudah diterjemahkan
    const en = lnKeInggris(kini);                    // teks baru dari kode, atau pertama kali
    lnAsliTeks.set(n, { asli: kini, en });
    if (en !== kini) n.nodeValue = en;
  } else if (rek && kini === rek.en && rek.en !== rek.asli) {
    n.nodeValue = rek.asli;
  }
}
function lnAlihAtribut(el) {
  if (el.closest(".material-symbols-outlined, .search-item")) return;
  let peta = lnAsliAtr.get(el);
  for (const a of LN_ATRIBUT) {
    if (!el.hasAttribute(a)) continue;
    const kini = el.getAttribute(a), rek = peta && peta[a];
    if (lnBahasa === "en") {
      if (rek && kini === rek.en) continue;
      const en = lnKeInggris(kini);
      if (!peta) { peta = {}; lnAsliAtr.set(el, peta); }
      peta[a] = { asli: kini, en };
      if (en !== kini) el.setAttribute(a, en);
    } else if (rek && kini === rek.en && rek.en !== rek.asli) {
      el.setAttribute(a, rek.asli);
    }
  }
}
function lnAlihBagian(akar) {
  try {
    if (akar.nodeType === 3) { lnAlihSimpul(akar); return; }
    if (akar.nodeType !== 1) return;
    const w = document.createTreeWalker(akar, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) lnAlihSimpul(n);
    lnAlihAtribut(akar);
    akar.querySelectorAll("[" + LN_ATRIBUT.join("],[") + "]").forEach(lnAlihAtribut);
  } finally { if (lnPengamat) lnPengamat.takeRecords(); }   // buang mutasi tulisan kita sendiri
}

let lnAntre = new Set(), lnAntreJadwal = 0;
function lnPasangPengamat() {
  const obs = lnPengamat = new MutationObserver((daftar) => {
    for (const m of daftar) {
      if (m.type === "childList") m.addedNodes.forEach((x) => lnAntre.add(x));
      else if (m.type === "characterData") lnAntre.add(m.target);
      else if (m.type === "attributes") lnAntre.add(m.target);
    }
    if (!lnAntreJadwal) lnAntreJadwal = requestAnimationFrame(() => {
      lnAntreJadwal = 0;
      const isi = [...lnAntre]; lnAntre = new Set();
      for (const x of isi) if (x.isConnected) lnAlihBagian(x);
    });
  });
  obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: LN_ATRIBUT });
}

function lnSetelBahasa(b) {
  lnBahasa = b === "en" ? "en" : "id";
  localStorage.setItem(LN_BAHASA_KUNCI, lnBahasa);
  document.documentElement.lang = lnBahasa;
  document.querySelectorAll(".lang button[data-bahasa]").forEach((x) => {
    const aktif = x.dataset.bahasa === lnBahasa;
    x.classList.toggle("active", aktif);
    x.setAttribute("aria-pressed", String(aktif));
  });
  lnAlihBagian(document.body);
  document.title = lnBahasa === "en" ? "Map · " + (typeof SITUS !== "undefined" ? SITUS.nama : "Langit Nusantara") : "Peta · " + (typeof SITUS !== "undefined" ? SITUS.nama : "Langit Nusantara");
  // Kata kunci Inggris ikut bisa dicari di menu parameter.
  document.querySelectorAll(".lnm-item[data-cari]").forEach((it) => {
    const nm = it.querySelector(".lnm-nama")?.textContent || "";
    if (!it.dataset.cariAsli) it.dataset.cariAsli = it.dataset.cari;
    it.dataset.cari = it.dataset.cariAsli + " " + nm.toLowerCase();
  });
  window.dispatchEvent(new Event("resize"));   // ukur ulang pil menu dan panel
}

function lnPasangBahasa() {
  document.querySelectorAll(".lang button[data-bahasa]").forEach((x) => {
    x.disabled = false;
    x.addEventListener("click", () => lnSetelBahasa(x.dataset.bahasa));
  });
  lnPasangPengamat();
  if (lnBahasa === "en") lnSetelBahasa("en");
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", lnPasangBahasa);
else lnPasangBahasa();
