<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/OpenWeatherMap-orange?style=for-the-badge&logo=openweathermap&logoColor=white" alt="OpenWeatherMap">
</p>

# 🌤️ WeatherGo — Weather-Based Destination Service

**WeatherGo** adalah aplikasi web rekomendasi destinasi wisata cerdas yang memberikan saran tempat wisata berdasarkan kondisi cuaca terkini, budget, dan preferensi aktivitas pengguna. Dibangun dengan arsitektur modular menggunakan **HTML, CSS, dan Vanilla JavaScript** murni.

---

## 📋 Daftar Isi

- [Tentang Aplikasi](#-tentang-aplikasi)
- [Fitur Utama](#-fitur-utama)
- [Screenshot](#-screenshot)
- [Struktur Proyek](#-struktur-proyek)
- [Teknologi yang Digunakan](#-teknologi-yang-digunakan)
- [Cara Instalasi & Menjalankan](#-cara-instalasi--menjalankan)
- [Konfigurasi API Key](#-konfigurasi-api-key)
- [Cara Penggunaan](#-cara-penggunaan)
- [Penjelasan Modul](#-penjelasan-modul)
- [Kategori Budget](#-kategori-budget)
- [Sistem Rekomendasi](#-sistem-rekomendasi)
- [Travel Score](#-travel-score)
- [Responsif & Kompatibilitas](#-responsif--kompatibilitas)
- [FAQ](#-faq)
- [Lisensi](#-lisensi)

---

## 🌍 Tentang Aplikasi

WeatherGo menggabungkan data cuaca real-time dengan database destinasi wisata Indonesia untuk memberikan rekomendasi yang relevan. Misalnya:

- ☀️ **Cuaca cerah** → Rekomendasi pantai, taman, dan wisata alam
- 🌧️ **Hujan** → Rekomendasi kafe, museum, dan tempat indoor
- ❄️ **Dingin** → Rekomendasi gunung, danau, dan air terjun
- ☁️ **Berawan** → Rekomendasi candi, taman, dan air terjun

Aplikasi ini dirancang dengan UI modern bergaya **dark futuristic** dengan efek **glassmorphism**, animasi halus, dan desain yang sepenuhnya responsif.

---

## ✨ Fitur Utama

### 1. 🌡️ Integrasi Cuaca Real-Time
- Menampilkan suhu, kondisi cuaca, kelembaban, kecepatan angin
- Indeks UV, tutupan awan, visibilitas, tekanan udara
- Waktu terbit & terbenam matahari
- Prakiraan cuaca 5 hari ke depan
- Pencarian kota & deteksi lokasi otomatis

### 2. 🎯 Rekomendasi Destinasi Cerdas
- Rekomendasi otomatis berdasarkan cuaca saat ini
- 20 destinasi wisata Indonesia dari 10 kategori
- Kartu destinasi dengan foto, rating, budget, dan deskripsi
- Tag aktivitas (berenang, hiking, fotografi, dll.)

### 3. 📍 Destinasi Terdekat
- Deteksi lokasi pengguna via Geolocation API
- Perhitungan jarak menggunakan rumus Haversine
- Destinasi diurutkan berdasarkan jarak terdekat

### 4. 💰 Sistem Filter Budget
- **Free** — Gratis
- **Under Rp50K** — Di bawah Rp50.000
- **Rp50K-100K** — Rp50.000 sampai Rp100.000
- **Rp100K-300K** — Rp100.000 sampai Rp300.000
- **Luxury** — Mewah (di atas Rp300.000)

### 5. 📊 Travel Score
- **Weather Comfort** — Kenyamanan cuaca
- **Crowd Level** — Tingkat keramaian
- **Air Quality** — Kualitas udara
- **Traffic** — Kondisi lalu lintas
- **Overall Score** — Skor keseluruhan

### 6. 🎨 Desain Premium
- Dark mode dengan glassmorphism
- Animasi partikel & orb mengambang
- Animasi cuaca (hujan, salju, awan)
- Loading screen & skeleton loader
- Toast notification
- Efek hover & micro-animasi
- Smooth scrolling
- Fully responsive (mobile, tablet, desktop)

---

## 📸 Screenshot

### Hero Section
![Hero](assets/images/beach.png)
> *Tampilan awal dengan search box dan animasi background*

### Fitur Cuaca
> *Dashboard cuaca menampilkan suhu, kondisi, dan detail cuaca lengkap serta prakiraan 5 hari*

### Kartu Destinasi
> *Kartu destinasi dengan foto, rating, badge cuaca & budget, tag aktivitas*

---

## 📁 Struktur Proyek

```
Weather-Based-Destination-Service/
│
├── 📄 index.html              # Halaman utama
├── 📄 README.md                # Dokumentasi (file ini)
│
├── 📂 css/
│   ├── style.css               # Design system, navbar, hero, footer
│   ├── weather.css             # Dashboard cuaca & prakiraan
│   ├── cards.css               # Kartu destinasi & filter
│   ├── animations.css          # Loading screen, animasi, toast
│   └── responsive.css          # Breakpoint responsif
│
├── 📂 js/
│   ├── api.js                  # Logika fetch API & data demo
│   ├── weather.js              # Render cuaca & travel score
│   ├── recommendation.js       # Filter & render rekomendasi
│   ├── nearby.js               # Geolokasi & kalkulasi jarak
│   ├── budget-filter.js        # Logika filter budget & aktivitas
│   ├── ui.js                   # Loading screen, navbar, toast, partikel
│   └── main.js                 # Inisialisasi app & event listener
│
├── 📂 assets/
│   ├── 📂 images/              # Foto-foto destinasi (AI-generated)
│   │   ├── beach.png
│   │   ├── cafe.png
│   │   ├── mountain.png
│   │   ├── waterfall.png
│   │   ├── nightmarket.png
│   │   ├── garden.png
│   │   ├── temple.png
│   │   ├── lake.png
│   │   └── museum.png
│   └── 📂 icons/               # Ikon kustom (opsional)
│
└── 📂 data/
    └── destinations.json       # Database 20 destinasi wisata
```

---

## 🛠️ Teknologi yang Digunakan

| Teknologi | Kegunaan |
|-----------|----------|
| **HTML5** | Struktur halaman dengan semantic HTML |
| **CSS3** | Styling dengan CSS Custom Properties & Glassmorphism |
| **Vanilla JavaScript** | Logika aplikasi tanpa framework |
| **OpenWeatherMap API** | Data cuaca real-time |
| **Geolocation API** | Deteksi lokasi pengguna |
| **Google Fonts (Poppins)** | Tipografi modern |
| **Font Awesome 6** | Ikon vektor |
| **Intersection Observer API** | Animasi scroll |

---

## 🚀 Cara Instalasi & Menjalankan

### Prasyarat
- Browser modern (Chrome, Firefox, Edge, Safari)
- Koneksi internet (untuk font, ikon, dan API cuaca)
- *(Opsional)* Code editor seperti VS Code

### Langkah 1: Download / Clone Proyek

```bash
# Clone repository
git clone https://github.com/username/weather-based-destination-service.git

# Masuk ke folder proyek
cd weather-based-destination-service
```

Atau download sebagai ZIP dan ekstrak.

### Langkah 2: Jalankan dengan Live Server (Direkomendasikan)

**Menggunakan VS Code:**
1. Buka folder proyek di VS Code
2. Install ekstensi **Live Server** oleh Ritwick Dey
3. Klik kanan pada `index.html` → **Open with Live Server**
4. Browser akan terbuka otomatis di `http://localhost:5500`

**Menggunakan Python:**
```bash
# Python 3
python -m http.server 8000

# Buka browser di http://localhost:8000
```

**Menggunakan Node.js:**
```bash
# Install http-server
npm install -g http-server

# Jalankan server
http-server -p 8000

# Buka browser di http://localhost:8000
```

### Langkah 3: Buka di Browser

Setelah server berjalan, aplikasi akan langsung bekerja dalam **mode demo** dengan data cuaca simulasi.

> ⚠️ **Penting:** Membuka `index.html` langsung dari file explorer (`file:///`) mungkin menyebabkan error CORS saat memuat `destinations.json`. Gunakan local server untuk pengalaman terbaik.

---

## 🔑 Konfigurasi API Key

Secara default, aplikasi berjalan dalam **mode demo** dengan data cuaca simulasi. Untuk menggunakan data cuaca real-time:

### Langkah 1: Dapatkan API Key Gratis

1. Kunjungi [OpenWeatherMap](https://openweathermap.org/)
2. Klik **Sign Up** dan buat akun gratis
3. Setelah login, buka [API Keys](https://home.openweathermap.org/api_keys)
4. Salin API key Anda

### Langkah 2: Masukkan API Key

Buka file `js/api.js` dan temukan baris berikut di bagian atas:

```javascript
const API_CONFIG = {
  WEATHER_API_KEY: 'YOUR_API_KEY_HERE',  // ← Ganti dengan API key Anda
  WEATHER_BASE_URL: 'https://api.openweathermap.org/data/2.5',
  GEOCODING_URL: 'https://api.openweathermap.org/geo/1.0',
  UNITS: 'metric'
};
```

Ganti `'YOUR_API_KEY_HERE'` dengan API key Anda:

```javascript
WEATHER_API_KEY: 'abc123def456ghi789',  // Contoh
```

### Langkah 3: Simpan & Refresh

Simpan file dan refresh browser. Sekarang aplikasi akan mengambil data cuaca real-time!

> 💡 **Tips:** API key gratis OpenWeatherMap memiliki limit 60 request/menit dan 1.000.000 request/bulan — lebih dari cukup untuk penggunaan personal.

---

## 📖 Cara Penggunaan

### 🔍 Mencari Cuaca Kota

1. Ketik nama kota di **search box** (contoh: `Jakarta`, `Bali`, `Tokyo`)
2. Klik tombol **Explore** atau tekan **Enter**
3. Data cuaca akan muncul di bagian Weather Dashboard
4. Rekomendasi destinasi otomatis diperbarui berdasarkan cuaca

### 📍 Menggunakan Lokasi Saat Ini

1. Klik ikon **📍 (lokasi)** di sebelah search box
2. Izinkan akses lokasi saat browser meminta permission
3. Cuaca lokasi Anda serta destinasi terdekat akan ditampilkan

### 💰 Memfilter Berdasarkan Budget

1. Scroll ke bagian **Destinations**
2. Klik tombol filter budget: `All`, `Free`, `Under Rp50K`, dll.
3. Kartu destinasi akan diperbarui secara dinamis
4. Gunakan filter aktivitas untuk menyaring lebih lanjut

### 📍 Melihat Destinasi Terdekat

1. Scroll ke bagian **Nearby Destinations**
2. Klik tombol **Detect My Location**
3. Destinasi akan diurutkan berdasarkan jarak dari lokasi Anda

### 📊 Membaca Travel Score

Setelah mencari cuaca, scroll ke bawah untuk melihat **Travel Score**:

| Skor | Arti |
|------|------|
| **Weather Comfort** | Seberapa nyaman cuaca untuk bepergian (suhu, kelembaban, angin) |
| **Crowd Level** | Estimasi keramaian (berdasarkan hari & jam) |
| **Air Quality** | Kualitas udara di area tersebut |
| **Traffic** | Kondisi lalu lintas estimasi |
| **Overall** | Rata-rata skor keseluruhan (0-100) |

Semakin tinggi skor overall, semakin ideal kondisi untuk bepergian.

---

## 📦 Penjelasan Modul

### `js/api.js` — API Handler
Menangani semua komunikasi dengan API eksternal:
- `fetchWeatherByCity(city)` — Ambil cuaca berdasarkan nama kota
- `fetchWeatherByCoords(lat, lon)` — Ambil cuaca berdasarkan koordinat
- `fetchForecast(lat, lon)` — Ambil prakiraan 5 hari
- `fetchUVIndex(lat, lon)` — Kalkulasi indeks UV
- `fetchAirQuality(lat, lon)` — Ambil data kualitas udara
- `fetchDestinations()` — Muat data destinasi dari JSON
- `generateDemoWeather()` — Data cuaca simulasi (mode demo)
- `generateDemoForecast()` — Data prakiraan simulasi

### `js/weather.js` — Weather Renderer
Menampilkan data cuaca di halaman:
- `renderCurrentWeather(data, uvIndex)` — Render kartu cuaca utama
- `renderForecast(forecastData)` — Render prakiraan 5 hari
- `renderTravelScore(weather, uv, air)` — Render skor perjalanan
- `createWeatherAnimation(code)` — Animasi latar belakang cuaca
- `getWeatherEmoji(code)` — Mapping kondisi cuaca ke emoji
- `getWeatherTag(data)` — Konversi cuaca ke tag rekomendasi

### `js/recommendation.js` — Recommendation Engine
Mengelola rekomendasi dan kartu destinasi:
- `initializeDestinations()` — Muat data destinasi
- `getWeatherRecommendations(tag)` — Filter berdasarkan cuaca
- `applyFilters()` — Terapkan semua filter aktif
- `renderDestinations(destinations, containerId)` — Render kartu
- `createDestinationCard(dest, index)` — Buat elemen kartu
- `updateRecommendations(weatherData)` — Update saat cuaca berubah

### `js/nearby.js` — Geolocation Module
Menangani lokasi dan jarak:
- `getUserLocation()` — Dapatkan lokasi pengguna
- `calculateDistance(lat1, lon1, lat2, lon2)` — Hitung jarak Haversine
- `getNearbyDestinations(destinations, location)` — Urutkan berdasarkan jarak
- `initNearbySection()` — Inisialisasi bagian nearby
- `refreshNearby()` — Refresh lokasi & nearby

### `js/budget-filter.js` — Budget Filter System
Mengelola filter budget dan aktivitas:
- `filterByBudget(destinations, budgetKey)` — Filter berdasarkan budget
- `renderBudgetFilters(containerId)` — Render tombol filter budget
- `handleBudgetFilter(budgetKey)` — Handler klik filter budget
- `renderActivityFilters(containerId)` — Render filter aktivitas
- `handleActivityFilter(activity)` — Handler klik filter aktivitas

### `js/ui.js` — UI Utilities
Menangani interaksi UI umum:
- `showLoadingScreen()` / `hideLoadingScreen()` — Loading screen
- `initNavbar()` — Navbar scroll effect & mobile toggle
- `initSmoothScroll()` — Smooth scrolling untuk anchor link
- `initScrollAnimations()` — Intersection Observer untuk fade-in
- `createParticles()` — Partikel latar belakang
- `showToast(message, type)` — Notifikasi toast
- `initBackToTop()` — Tombol back-to-top

### `js/main.js` — App Entry Point
Titik masuk aplikasi:
- `initApp()` — Inisialisasi semua modul
- `setupEventListeners()` — Pasang semua event listener
- `handleSearch()` — Handler pencarian cuaca
- `searchWeather(city)` — Logika pencarian cuaca by kota
- `searchWeatherByCoords(lat, lon)` — Pencarian cuaca by koordinat

---

## 💰 Kategori Budget

| Kategori | Range Harga | Contoh Destinasi |
|----------|-------------|------------------|
| 🎁 Free | Rp0 | Ubud Art Market |
| 🪙 Under Rp50K | Rp1 - Rp49.999 | Anomali Coffee, Malioboro, Museum Nasional |
| 💵 Rp50K-100K | Rp50.000 - Rp100.000 | Kuta Beach, Tanah Lot, Kawah Ijen |
| 💳 Rp100K-300K | Rp100.001 - Rp300.000 | Mount Bromo, Borobudur, Nusa Penida |
| 💎 Luxury | > Rp300.000 | Raja Ampat, AYANA Resort & Spa |

---

## 🧠 Sistem Rekomendasi

Algoritma rekomendasi menggunakan **scoring system**:

```
Skor = (kecocokan tag cuaca × 3) + (kecocokan kategori × 2) + (rating / 5)
```

Mapping cuaca ke kategori destinasi:

| Cuaca | Kategori yang Direkomendasikan |
|-------|-------------------------------|
| ☀️ Sunny | Beach, Garden, Nature, Temple, Resort, Market |
| 🌧️ Rainy | Cafe, Museum, Market, Landmark |
| ❄️ Cold | Mountain, Lake, Waterfall, Cafe |
| ☁️ Cloudy | Waterfall, Temple, Garden, Nature, Museum |
| 🌤️ Clear | Beach, Temple, Market, Garden, Nature, Resort |

---

## 📊 Travel Score

Travel Score dihitung berdasarkan beberapa faktor:

### Weather Comfort (Kenyamanan Cuaca)
- Suhu ideal: 20°C - 32°C mendapat skor tinggi
- Kelembaban > 80% mengurangi skor
- Hujan mengurangi skor -20
- Angin > 10 m/s mengurangi skor

### Crowd Level (Tingkat Keramaian)
- Weekend lebih ramai (+15)
- Jam sibuk 10:00-16:00 (+10)
- Hujan mengurangi keramaian (-20)

### Air Quality (Kualitas Udara)
- AQI 1 (Baik) = 95%
- AQI 2 (Sedang) = 80%
- AQI 3 (Cukup) = 60%
- AQI 4 (Buruk) = 35%
- AQI 5 (Sangat Buruk) = 15%

### Traffic (Lalu Lintas)
- Rush hour pagi (07:00-09:00) = skor tinggi (ramai)
- Rush hour sore (16:00-19:00) = skor tinggi (ramai)
- Malam hari (22:00-05:00) = skor rendah (sepi)

---

## 📱 Responsif & Kompatibilitas

Aplikasi dioptimasi untuk berbagai ukuran layar:

| Breakpoint | Perangkat | Penyesuaian |
|------------|-----------|-------------|
| < 480px | Mobile kecil | Font lebih kecil, filter horizontal scroll |
| < 768px | Mobile | Navbar hamburger, grid 1 kolom, search vertikal |
| < 1024px | Tablet | Weather dashboard 1 kolom, footer 2 kolom |
| ≥ 1440px | Desktop besar | Grid 4 kolom, container lebih lebar |

### Browser yang Didukung
- ✅ Google Chrome (recommended)
- ✅ Mozilla Firefox
- ✅ Microsoft Edge
- ✅ Safari
- ✅ Opera

---

## ❓ FAQ

### Q: Apakah perlu API key untuk menjalankan aplikasi?
**A:** Tidak. Aplikasi berjalan dalam mode demo secara default dengan data cuaca simulasi. API key hanya diperlukan untuk data cuaca real-time.

### Q: Mengapa data cuaca tidak muncul?
**A:** Pastikan Anda:
1. Sudah memasukkan API key yang valid di `js/api.js`
2. Menunggu beberapa menit setelah membuat API key baru (aktivasi memerlukan waktu)
3. Memiliki koneksi internet yang stabil

### Q: Mengapa lokasi tidak terdeteksi?
**A:** Pastikan:
1. Browser memiliki izin akses lokasi
2. Anda menggunakan HTTPS atau localhost (geolokasi memerlukan secure context)
3. GPS/lokasi diaktifkan di perangkat Anda

### Q: Bisakah menambahkan destinasi baru?
**A:** Ya! Buka `data/destinations.json` dan tambahkan objek baru dengan format yang sama. Contoh:
```json
{
  "id": 21,
  "name": "Nama Destinasi",
  "location": "Kota, Indonesia",
  "lat": -6.200,
  "lng": 106.800,
  "description": "Deskripsi singkat destinasi.",
  "image": "assets/images/nama-foto.png",
  "rating": 4.5,
  "budget": "Under Rp50K",
  "budgetValue": 25000,
  "distance": 0,
  "weatherTag": "sunny",
  "category": "beach",
  "activities": ["swimming", "photography"],
  "openHours": "08:00 - 17:00",
  "bestTime": "April - October"
}
```

### Q: Apakah data disimpan di server?
**A:** Tidak. Semua data diproses secara lokal di browser Anda. Tidak ada data yang dikirim ke server pihak ketiga selain request ke OpenWeatherMap API.

---

## 📄 Lisensi

Proyek ini dibuat untuk tujuan edukasi dan portfolio. Bebas digunakan dan dimodifikasi.

---

<p align="center">
  Dibuat dengan ☁️ dan ☀️ oleh <strong>WeatherGo Team</strong>
</p>
