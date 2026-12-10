# Stickman Parkour Runner (Game 2D Offline)

Game 2D endless runner ringan berbasis **HTML5 Canvas + Vanilla JavaScript** dengan **Menu Awal**, **Sistem 6 Skill Aktif**, **Sistem Koin (+3 per koin)**, serta **Database Offline Per-Perangkat (IndexedDB + localStorage)** untuk membeli & memakai **Baju**, **Aura**, dan **Skill**.

## Cara Menjalankan (100% Offline)
1. Buka folder projek ini.
2. Klik dua kali `index.html` di browser (Chrome, Edge, Firefox, dll).
3. Di **Menu Awal**, klik **Mulai Lari** atau buka **Shop** untuk membeli Baju, Aura, dan Skill dengan koin.
4. Setiap laptop/perangkat menyimpan Koin, High Score, dan item Shop secara lokal terpisah — sehingga jika dibuka di laptop berbeda, Koin dan High Score otomatis mulai dari awal.

## Kontrol Permainan
- **Lompat / Double Jump**: `Space`, `W`, `Panah Atas (↑)`, ketuk layar, atau tombol **LOMPAT**.
- **Slide (Meluncur)**: Tahan `S`, `Panah Bawah (↓)`, geser ke bawah, atau tombol **SLIDE**.
- **Skill 1 — Dash Penghancur**: `Q` atau `1` (wajib untuk menembus **Barikade Baja** & **Gerbang Laser**!).
- **Skill 2 — Perisai Energi**: `E` atau `2` (beli di Shop).
- **Skill 3 — Gelombang Kejut**: `F` atau `3` (beli di Shop).
- **Skill 4 — Magnet Koin**: `C` atau `4` (beli di Shop).
- **Skill 5 — Kronos (Slow-Mo)**: `V` atau `5` (beli di Shop).
- **Skill 6 — Hujan Koin**: `X` atau `6` (beli di Shop).
- **Jeda**: `P` / `Esc` | **Suara**: `M` | **Ulangi**: `R`.

## Database Offline & Kustomisasi
- **Database Shop & Profil Per-Perangkat** (`js/database.js`): Mengikat profil ke `deviceId` lokal di masing-masing browser/laptop via **IndexedDB** (`StickmanRunnerDB` v2) dengan cadangan **localStorage**.
- **Asset Gambar Browser** (`assets/images/*.svg` & `js/assets.js`): Seluruh gambar rintangan, koin, baju, aura, dan skill tersimpan lokal dan mudah diganti melalui `ASSET_MANIFEST` di `js/assets.js`.
- **Rintangan & Nilai Koin** (`js/config.js`): Edit `COIN_VALUE` atau `OBSTACLE_DEFS` di `js/config.js`.
