# Dokumentasi REST API — FlipPlay

Base URL lokal: **`http://127.0.0.1:8000/api`**

- Semua request dan error di route `api/*` mengembalikan respons **JSON**.
- Untuk endpoint **Auth = Ya (Bearer)**, kirim header: `Authorization: Bearer <JWT_TOKEN>`.
- Endpoint **Auth** (`register`, `login`, `me`, `logout`) mengembalikan properti langsung di **root JSON** (contoh: `result.token`, `result.user.role`).
- Endpoint **Media** (`MediaResource`) membungkus data dalam properti **`data`**, dan endpoint list menyediakan informasi pagination di **`meta`** (`current_page`, `last_page`, `per_page`, `total`) serta **`links`**.

---

## Daftar Endpoint API

| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | Tidak | Public | Mendaftarkan pengguna baru (selalu mendapat role default `user`; field `role` dari client diabaikan) |
| `POST` | `/api/auth/login` | Tidak | Public | Verifikasi email & password; mengembalikan token JWT dan profil user |
| `GET` | `/api/auth/me` | Ya (Bearer) | `user`, `creator` | Mengembalikan profil user yang sedang terautentikasi |
| `POST` | `/api/auth/logout` | Ya (Bearer) | `user`, `creator` | Menginvalidasi dan mem-blacklist token JWT aktif |
| `GET` | `/api/media` | Tidak | Public | Menampilkan daftar media FlipPlay dengan pagination (`?page=1&per_page=9`), pencarian (`?search=`/`?title=`), dan filter tipe (`?type=anime\|manga`) |
| `GET` | `/api/media/{media}` | Tidak | Public | Menampilkan detail satu media beserta daftar kolektor (`users`) dan `file_url` |
| `POST` | `/api/media` | Ya (Bearer) | `creator` | Menambahkan media baru ke katalog (mendukung `FormData` upload field `thumbnail`) |
| `PUT/PATCH` | `/api/media/{media}` | Ya (Bearer) | `creator` | Memperbarui data/cover media katalog (untuk file upload gunakan `POST` + `_method=PATCH`) |
| `DELETE` | `/api/media/{media}` | Ya (Bearer) | `creator` | Menghapus media dari katalog beserta file gambar di disk `public` |
| `GET` | `/api/creator-studio/media` | Ya (Bearer) | `creator` | Daftar media khusus halaman Creator Studio (pagination, search, filter) |
| `POST` | `/api/creator-studio/media` | Ya (Bearer) | `creator` | Menambahkan media baru melalui Creator Studio (mendukung `FormData` + `thumbnail`) |
| `GET` | `/api/creator-studio/media/{media}` | Ya (Bearer) | `creator` | Detail satu media di Creator Studio |
| `PUT/PATCH` | `/api/creator-studio/media/{media}` | Ya (Bearer) | `creator` | Memperbarui media & opsional mengganti cover (untuk file upload gunakan `POST` + `_method=PATCH`) |
| `DELETE` | `/api/creator-studio/media/{media}` | Ya (Bearer) | `creator` | Menghapus media & file cover dari Creator Studio |
| `GET` | `/api/users/{user}/collection` | Ya (Bearer) | Pemilik akun, `creator` | Menampilkan koleksi anime/manga milik user beserta progres (user lain ditolak `403`) |
| `POST` | `/api/users/{user}/collection` | Ya (Bearer) | Pemilik akun | Menambahkan media ke koleksi pribadi sendiri (`403` jika milik user lain, `409` jika sudah ada) |
| `PATCH` | `/api/users/{user}/collection/{media}` | Ya (Bearer) | Pemilik akun | Memperbarui progres nonton/baca media di koleksi pribadi sendiri (`403` jika milik user lain) |
| `DELETE` | `/api/users/{user}/collection/{media}` | Ya (Bearer) | Pemilik akun | Menghapus media dari koleksi pribadi sendiri (`403` jika milik user lain) |

---

## Contoh Request & Response

### 1. Register (`POST /api/auth/register`)
**Request (JSON):**
```json
{
  "name": "Budi Santoso",
  "email": "budi@flipplay.com",
  "password": "password123"
}
```
**Response (`201 Created`):**
```json
{
  "message": "User registered successfully",
  "user": {
    "id": 3,
    "name": "Budi Santoso",
    "email": "budi@flipplay.com",
    "tier": "Premium",
    "role": "user",
    "created_at": "2026-12-23T12:00:00.000000Z",
    "updated_at": "2026-12-23T12:00:00.000000Z"
  }
}
```

### 2. Login (`POST /api/auth/login`)
**Request (JSON):**
```json
{
  "email": "creator@flipplay.com",
  "password": "creator123"
}
```
**Response (`200 OK`):**
```json
{
  "message": "Login successfully",
  "user": {
    "id": 2,
    "name": "FlipPlay Creator",
    "email": "creator@flipplay.com",
    "tier": "Creator Studio",
    "role": "creator"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "expires_in": 3600
}
```

### 3. Get Profile (`GET /api/auth/me`)
**Header:** `Authorization: Bearer <token>`
**Response (`200 OK`):**
```json
{
  "user": {
    "id": 2,
    "name": "FlipPlay Creator",
    "email": "creator@flipplay.com",
    "tier": "Creator Studio",
    "role": "creator"
  }
}
```

### 4. Logout (`POST /api/auth/logout`)
**Header:** `Authorization: Bearer <token>`
**Response (`200 OK`):**
```json
{
  "message": "Successfully logged out"
}
```

### 5. Daftar Media Publik dengan Pagination (`GET /api/media?page=1&per_page=9`)
**Response (`200 OK`):**
```json
{
  "data": [
    {
      "id": 1,
      "code": "ANM-001",
      "title": "Black Clover: Sword of the Wizard King",
      "type": "anime",
      "genre": "Aksi, Fantasi, Shonen",
      "rating": 8.15,
      "synopsis": "Asta yang terlahir tanpa sihir tetap bertekad membuktikan mimpinya menjadi Kaisar Sihir.",
      "is_available": true,
      "file_path": "media/example.png",
      "file_url": "http://127.0.0.1:8000/storage/media/example.png",
      "total_episodes": 170,
      "studio": "Studio Pierrot",
      "resolution": "1080p Full HD",
      "has_sub_indo": true
    }
  ],
  "links": {
    "first": "http://127.0.0.1:8000/api/media?page=1",
    "last": "http://127.0.0.1:8000/api/media?page=1",
    "prev": null,
    "next": null
  },
  "meta": {
    "current_page": 1,
    "last_page": 1,
    "per_page": 9,
    "total": 5
  }
}
```

### 6. Tambah Media + Upload Thumbnail (`POST /api/creator-studio/media`)
**Header:** `Authorization: Bearer <creator_token>` (jangan set `Content-Type` manual; gunakan `multipart/form-data`)
**FormData Fields:**
- `code`: `ANM-004`
- `title`: `Jujutsu Kaisen`
- `type`: `anime` *(atau `manga`)*
- `genre`: `Aksi, Supranatural`
- `rating`: `8.75`
- `synopsis`: `Yuji Itadori menelan jari kutukan Sukuna.`
- `is_available`: `true` *(dikonversi otomatis oleh `prepareForValidation()`)*
- `total_episodes`: `24` *(wajib bila `type=anime`)*
- `studio`: `MAPPA` *(wajib bila `type=anime`)*
- `resolution`: `1080p Full HD` *(opsional)*
- `has_sub_indo`: `true` *(opsional)*
- `thumbnail`: *(file `jpg`/`jpeg`/`png`/`webp`, maks. 10 MB, opsional)*

> Untuk `type=manga`, ganti field anime dengan `total_chapters` (wajib), `author` (wajib), `is_colored` (opsional), `is_completed` (opsional).

**Response:** `201 Created` (mengembalikan `MediaResource` dengan `file_path` dan `file_url`).

### 7. Update Media + Opsional Ganti Thumbnail (`POST /api/creator-studio/media/{id}`)
Karena PHP tidak mem-parsing `multipart/form-data` pada method `PATCH`/`PUT`, gunakan **method spoofing**:
- Method: `POST`
- Header: `Authorization: Bearer <creator_token>`
- FormData: sertakan `_method = PATCH`, field yang ingin diubah, dan opsional `thumbnail` (file baru). Jika `thumbnail` tidak dikirim, gambar lama tetap dipertahankan.

---

## Contoh Respons Error

### `422 Unprocessable Content` (Validasi Gagal)
```json
{
  "message": "The title field is required. (and 1 more error)",
  "errors": {
    "title": ["The title field is required."],
    "thumbnail": ["The thumbnail field must be an image."]
  }
}
```

### `401 Unauthorized` (Token Hilang / Tidak Valid / Sudah Logout)
```json
{
  "message": "Unauthenticated."
}
```

### `403 Forbidden` (Role Tidak Berhak)
```json
{
  "message": "Forbidden. Anda tidak memiliki hak akses untuk endpoint ini."
}
```

### `404 Not Found` (Resource Tidak Ditemukan)
```json
{
  "message": "No query results for model [App\\Models\\Media] 99999"
}
```
