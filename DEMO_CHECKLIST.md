# Demo Checklist — Modul 6 (FlipPlay Full-Stack)

Gunakan daftar ini saat live demo di depan asisten. Pastikan backend dan frontend sudah aktif:
- **MySQL (Laragon/XAMPP):** Start All
- **Backend:** `cd flipplay-api` → `php artisan migrate:fresh --seed` (jika ingin data awal bersih) → `php artisan serve` (`http://127.0.0.1:8000`)
- **Frontend:** Buka `frontend/index.html` dengan Live Server (`http://127.0.0.1:5500/frontend/index.html`) atau `npx serve frontend -l 5500`

---

## 14 Alur Demo End-to-End Wajib

- [ ] **1. Registrasi & login sebagai pengguna baru (`role: user`)**
  - Buka `register.html`, daftarkan akun baru (mis. `budi@flipplay.com`, password `password123`).
  - Pastikan muncul redirect ke `login.html` dengan banner sukses.
  - Login dengan akun baru tersebut.

- [ ] **2. Token tersimpan di `localStorage` & halaman utama memuat data asli dari API**
  - Buka DevTools → tab **Application → Local Storage** → pastikan key `token` dan `userRole` (`user`) tersimpan.
  - Pada `index.html`, katalog anime/manga dari database tampil (bukan dummy) dengan loading state singkat sebelum kartu muncul.

- [ ] **3. Menu Creator Studio tidak ditampilkan kepada role `user`**
  - Periksa navbar di `index.html`: menu **Creator Studio** tidak tampil (`hidden`).

- [ ] **4. Membuka URL `creator-studio.html` langsung sebagai `user` (atau tanpa login) dialihkan ke `login.html`**
  - Akses langsung `http://127.0.0.1:5500/frontend/creator-studio.html`.
  - Halaman langsung redirect ke `login.html` dengan banner peringatan/penolakan yang jelas tanpa menampilkan isi Creator Studio.

- [ ] **5. Login sebagai akun `creator`**
  - Login dengan `creator@flipplay.com` / `creator123`.
  - Pastikan `localStorage.userRole` berubah menjadi `creator`.

- [ ] **6. Menu Creator Studio muncul setelah login berhasil**
  - Di navbar `index.html`, menu **Creator Studio** langsung tampil dan bisa diklik untuk membuka `creator-studio.html`.

- [ ] **7. Submit form konten baru dengan data tidak valid → error `422` tampil per field**
  - Di `creator-studio.html`, klik **Simpan Media** dengan input kosong atau format file salah (mis. `.pdf`).
  - Periksa tidak ada `alert()` generik: pesan error tampil tepat di bawah masing-masing input (`#error-code`, `#error-title`, `#error-genre`, dll.) dan fokus pindah ke input invalid pertama.

- [ ] **8. Creator mengunggah file cover/gambar menggunakan `FormData`**
  - Isi seluruh field anime/manga yang valid (mis. kode `ANM-004`, judul `Jujutsu Kaisen`, rating `8.75`, episode `24`, studio `MAPPA`), lalu pilih file gambar `.jpg`/`.png`/`.webp` pada input **Cover / Thumbnail**.
  - Perhatikan preview gambar muncul sebelum upload.
  - Klik **Simpan Media** → tombol berubah menjadi `"Menyimpan..."` (disabled) sampai respons `201 Created` diterima.
  - Di DevTools → tab **Network**, pastikan request dikirim sebagai `multipart/form-data` dengan header `Authorization: Bearer ...`.

- [ ] **9. Konten yang baru diunggah langsung tampil di halaman utama**
  - Daftar di Creator Studio langsung ter-update tanpa reload manual.
  - Buka kembali `index.html` → media baru lengkap dengan thumbnail-nya langsung tampil dari API.

- [ ] **10. File yang diunggah dapat diakses melalui URL dari API (tidak 404)**
  - Klik **Lihat File** (di `index.html`) atau **Buka File** (di `creator-studio.html`).
  - Gambar terbuka penuh di browser melalui URL `http://127.0.0.1:8000/storage/media/...`.

- [ ] **11. Creator mengubah dan/atau menghapus konten melalui antarmuka**
  - Klik **Edit** pada salah satu media → form terisi otomatis (termasuk preview cover lama). Ubah judul/rating (opsional ganti file) → klik **Simpan Perubahan** → dikirim via `POST` + `_method=PATCH`.
  - Klik **Hapus** pada media → muncul dialog konfirmasi `<dialog>` → klik **Hapus Media** → media terhapus dari DB & storage, daftar langsung diperbarui.

- [ ] **12. Token dihapus lewat DevTools lalu aksi protected dicoba → `401` & redirect ke `login.html`**
  - Di DevTools → **Application → Local Storage**, ubah nilai `token` menjadi string acak (mis. `token-palsu`) **atau** hapus token sambil berada di `creator-studio.html`.
  - Klik **Cek Sesi Aktif (/auth/me)** atau **Verifikasi Sesi (/auth/me)** di `index.html` (atau klik **Simpan Media** / **Hapus**).
  - Request dibalas `401 Unauthorized`, sesi lokal dibersihkan, dan browser otomatis mengarahkan ke `login.html` dengan pesan **"Sesi berakhir, silakan login ulang."**
  - *(Catatan: jika `token` dihapus total saat masih di halaman `index.html` lalu menekan **Verifikasi Sesi**, endpoint `/auth/me` tetap dipanggil tanpa header `Authorization`, dibalas `401`, dan redirect ke `login.html`!)*

- [ ] **13. Login kembali lalu klik Logout**
  - Login sebagai `user` atau `creator`, lalu klik tombol **Logout** di navbar.
  - Di tab **Network**, pastikan `POST /api/auth/logout` dipanggil, lalu `token` & `userRole` terhapus dari `localStorage` dan halaman kembali ke `login.html`.

- [ ] **14. Setelah logout, mencoba melakukan aksi protected → request ditolak**
  - Coba buka `creator-studio.html` langsung → ditolak & dialihkan ke `login.html`.
  - Atau di Postman, coba pakai kembali token sebelum logout ke `GET /api/auth/me` → dibalas **`401 Unauthorized`** (karena token sudah masuk blacklist server).

---

## Troubleshooting Cepat

| Gejala | Penyebab Umum | Solusi |
|---|---|---|
| `Failed to fetch` / `blocked by CORS policy` | Server Laravel belum nyala atau origin frontend belum terdaftar | Jalankan `php artisan serve`, cek `allowed_origins` di `flipplay-api/config/cors.php`, lalu jalankan `php artisan config:clear` |
| Gambar `file_url` error `404` | Symlink `public/storage` belum ada atau `APP_URL` tidak sesuai port | Jalankan `php artisan storage:link` dan pastikan `APP_URL=http://127.0.0.1:8000` di `flipplay-api/.env` |
| Kolom `file_path` tidak ditemukan (SQL error) | Migrasi terbaru belum dijalankan | Start MySQL lalu jalankan `php artisan migrate:fresh --seed` di `flipplay-api/` |
| Login error `401` padahal password benar | Database kosong / belum di-seed | Jalankan `php artisan db:seed` (atau `php artisan migrate:fresh --seed`) |
