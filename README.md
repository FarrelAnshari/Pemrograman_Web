# FlipPlay — Full-Stack Katalog Anime & Manga (Demo Modul 6)

FlipPlay adalah aplikasi katalog **Anime & Manga** yang dibangun menggunakan **Laravel 12 REST API** (autentikasi JWT, otorisasi berbasis role / RBAC, upload thumbnail ke disk publik, dan CORS) serta **frontend JavaScript murni (HTML + CSS + ES Modules)** tanpa framework berat.

---

## Teknologi yang Digunakan

| Lapisan | Teknologi |
|---|---|
| Backend API | Laravel 12, PHP 8.3+, Eloquent ORM |
| Autentikasi & RBAC | `php-open-source-saver/jwt-auth` (HS256 + Blacklist logout), custom middleware `CheckRole` |
| Database | MySQL (`flipplay_db`) |
| File Storage | Laravel Filesystem disk `public` (`storage/app/public` + symlink `public/storage`) |
| Frontend | HTML5 semantik, CSS modern responsif, Vanilla JavaScript (ES Modules, `fetch`, `FormData`, `<dialog>`) |
| Pengujian API | Postman Collection v2.1 & PHPUnit Feature Tests |

---

## Struktur Folder Utama

```text
Demo 1-6/
├── flipplay-api/                       # Backend Laravel 12 REST API (lanjutan Modul 4 & 5)
│   ├── app/Http/Controllers/Api/       # AuthController, MediaController, UserCollectionController
│   ├── app/Http/Middleware/            # CheckRole (alias: role)
│   ├── app/Http/Requests/              # Form Request Validation (JSON & FormData)
│   ├── app/Http/Resources/             # MediaResource (file_path, file_url), UserResource
│   ├── app/Models/                     # User (JWTSubject), Media
│   ├── config/                         # auth.php (guard api=jwt), cors.php, jwt.php, filesystems.php
│   ├── database/migrations/            # users (+role), media (+file_path), media_user
│   ├── database/seeders/               # DatabaseSeeder, CreatorSeeder
│   ├── routes/api.php                  # Public, Protected (auth:api), dan Creator-Only (role:creator)
│   ├── tests/Feature/                  # FlipPlayApiTest, Module5AuthRbacUploadTest
│   └── .env.example                    # Template konfigurasi environment backend
├── frontend/                           # Frontend Vanilla JS (Demo Modul 6)
│   ├── css/styles.css                  # Stylesheet responsif & accessible
│   ├── js/
│   │   ├── config.js                   # Sumber terpusat API_BASE_URL & STORAGE_KEYS
│   │   ├── api.js                      # Wrapper apiFetch terpusat + global handler 401
│   │   ├── auth.js                     # Manajemen sesi localStorage, renderNavigation, requireRole, logout
│   │   ├── ui.js                       # escapeHtml (anti-XSS), banner, toast, error per field, dialog
│   │   ├── catalog.js                  # Logika index.html (katalog, filter, pagination, koleksi)
│   │   ├── login.js                    # Logika login.html
│   │   ├── register.js                 # Logika register.html
│   │   └── creator-studio.js           # Logika creator-studio.html (CRUD + FormData upload)
│   ├── index.html                      # Halaman utama katalog FlipPlay
│   ├── login.html                      # Halaman login
│   ├── register.html                   # Halaman registrasi (otomatis role: user)
│   ├── creator-studio.html             # Halaman manajemen media khusus role: creator
│   └── .env.example                    # Template VITE_API_BASE_URL jika memakai Vite
├── postman/
│   └── FlipPlay_Modul6.postman_collection.json
├── API.md                              # Dokumentasi lengkap seluruh endpoint API
├── DEMO_CHECKLIST.md                   # Checklist 14 alur demo end-to-end
└── README.md                           # Dokumentasi utama project
```

---

## Instalasi & Menjalankan Backend (`flipplay-api/`)

1. Masuk ke folder backend dan install dependency:
   ```powershell
   cd flipplay-api
   composer install
   ```
2. Salin `.env.example` menjadi `.env`, lalu sesuaikan kredensial MySQL lokal Anda:
   ```powershell
   Copy-Item .env.example .env
   ```
   *(Di macOS/Linux gunakan `cp .env.example .env`.)*
3. Generate `APP_KEY` dan `JWT_SECRET`:
   ```powershell
   php artisan key:generate
   php artisan jwt:secret
   ```
4. Pastikan database MySQL `flipplay_db` sudah dibuat dan MySQL (Laragon/XAMPP) aktif, lalu jalankan migrasi & seeder:
   ```powershell
   php artisan migrate --seed
   ```
   *(Gunakan `php artisan migrate:fresh --seed` jika ingin mereset database ke kondisi awal demo.)*
5. Buat symlink storage publik dan bersihkan cache konfigurasi:
   ```powershell
   php artisan storage:link
   php artisan config:clear
   ```
6. Jalankan server backend:
   ```powershell
   php artisan serve
   ```
   Backend aktif di **`http://127.0.0.1:8000`**.

---

## Menjalankan Frontend (`frontend/`)

Base URL API disimpan terpusat di [frontend/js/config.js](frontend/js/config.js) (default `http://127.0.0.1:8000/api`, atau membaca `import.meta.env.VITE_API_BASE_URL` bila dijalankan melalui Vite).

### Opsi A — VS Code Live Server (Paling Cepat)
1. Buka folder `Demo 1-6` di VS Code.
2. Klik kanan `frontend/index.html` → **Open with Live Server**.
3. Browser terbuka di `http://127.0.0.1:5500/frontend/index.html`.

### Opsi B — Server Statis Node (`npx serve`)
```powershell
npx serve frontend -l 5500
```
Akses di `http://localhost:5500`.

### Catatan Konfigurasi CORS
`flipplay-api/config/cors.php` sudah mengizinkan origin lokal berikut:
- `http://127.0.0.1:5500` & `http://localhost:5500` (Live Server / serve)
- `http://localhost:5173` & `http://127.0.0.1:5173` (Vite)
- `http://localhost:3000` & `http://localhost:8080`

Jika Anda menjalankan frontend di origin lain, tambahkan origin tersebut ke `allowed_origins` di `flipplay-api/config/cors.php`, lalu jalankan `php artisan config:clear`.

---

## Akun Demo (Seeder Lokal)

| Role | Email | Password | Hak Akses |
|---|---|---|---|
| `user` | `farrelmaulana.anshari@gmail.com` | `password123` | Katalog publik, profil (`/auth/me`), logout, koleksi pribadi (`/users/{user}/collection`) |
| `creator` | `creator@flipplay.com` | `creator123` | Semua hak `user` + akses penuh **Creator Studio** (`/api/creator-studio/media` & upload cover/thumbnail) |

---

## Dokumentasi Terkait

- [API.md](API.md) — Tabel lengkap seluruh endpoint (`Method | Endpoint | Auth | Role | Deskripsi`) beserta contoh request/response dan error (`422`, `401`, `403`, `404`).
- [DEMO_CHECKLIST.md](DEMO_CHECKLIST.md) — Panduan verifikasi 14 alur demo end-to-end sesuai rubrik Modul 6.
- [postman/FlipPlay_Modul6.postman_collection.json](postman/FlipPlay_Modul6.postman_collection.json) — Koleksi Postman v2.1 siap import (variabel `base_url` dan auto-save `token`).

---

## Ringkasan Deploy Readiness (Produksi)

Saat akan di-deploy ke **Railway (Backend)** dan **Vercel (Frontend)**:
- **Backend:** Set `APP_ENV=production`, `APP_DEBUG=false`, generate ulang `APP_KEY` & `JWT_SECRET` terpisah dari lokal, gunakan database production, jalankan `php artisan migrate --force` dan `php artisan storage:link`. Pasang **Volume** di `/app/storage/app/public` agar file upload tidak hilang saat redeploy, dan atur `LOG_CHANNEL=stderr` dengan `LOG_STDERR_FORMATTER=\Monolog\Formatter\JsonFormatter`.
- **Frontend:** Isi `VITE_API_BASE_URL` (atau ubah `frontend/js/config.js`) ke domain `https://<backend>.up.railway.app/api`, lalu daftarkan domain `https://<frontend>.vercel.app` di `allowed_origins` pada `flipplay-api/config/cors.php`.
- **Keamanan Repository:** File `.env` sudah masuk ke `flipplay-api/.gitignore`; jangan pernah meng-commit `JWT_SECRET`, `APP_KEY`, atau password database produksi.
