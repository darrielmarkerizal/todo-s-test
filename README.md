# Todo List - Fullstack (FastAPI + React)

Aplikasi Todo List sederhana dengan autentikasi (Login JWT) dan operasi CRUD.
Backend menggunakan **FastAPI (Python)**, frontend menggunakan **React + Vite**.
Data todo disimpan di memory (list), sesuai ketentuan soal (tanpa database).

**Video penjelasan:** https://youtu.be/X6nAFCnG8e4

---

## Daftar Isi

- [Arsitektur Singkat](#arsitektur-singkat)
- [Cara Menjalankan](#cara-menjalankan)
- [Dokumentasi API (Backend)](#dokumentasi-api-backend)
- [Struktur & Logika Frontend](#struktur--logika-frontend)
- [Keputusan Desain](#keputusan-desain)

---

## Arsitektur Singkat

```
Browser (React)  --- HTTP + JWT --->  FastAPI  --- in-memory list ---> data todo
   localStorage: token                 validasi token tiap request /todos
```

Alur autentikasi:

1. User login dengan email/password dummy.
2. Backend memvalidasi dan mengembalikan JWT.
3. Frontend menyimpan JWT di `localStorage`.
4. Setiap request ke `/todos` menyertakan header `Authorization: Bearer <token>`.
5. Backend menolak (401/403) bila token tidak ada atau tidak valid.

---

## Cara Menjalankan

### Backend (FastAPI)

```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

- API berjalan di `http://localhost:8000`
- Dokumentasi interaktif (Swagger UI) otomatis tersedia di `http://localhost:8000/docs`
- User dummy: `test@test.com` / `123456`

### Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

- Aplikasi berjalan di `http://localhost:5173`
- URL backend dikonfigurasi lewat `.env` (`VITE_API_URL`, default `http://localhost:8000`)

Jalankan keduanya secara paralel, lalu buka `http://localhost:5173` di browser.

---

## Dokumentasi API (Backend)

Base URL: `http://localhost:8000`

Semua endpoint `/todos` bersifat **protected**: wajib menyertakan header
`Authorization: Bearer <token>`. Tanpa header valid, server membalas `403`
(header tidak ada) atau `401` (token tidak valid/kadaluarsa).

### Auth

#### POST /login

Memvalidasi kredensial terhadap user dummy dan mengembalikan JWT.

Request body:

```json
{
  "email": "test@test.com",
  "password": "123456"
}
```

Response `200 OK`:

```json
{
  "access_token": "<jwt-token>",
  "token_type": "bearer"
}
```

Response `401 Unauthorized` (kredensial salah):

```json
{ "detail": "Invalid credentials" }
```

Token memiliki masa berlaku 60 menit (`exp` claim) dan menyimpan email user pada
claim `sub`.

### Todos (protected)

#### GET /todos

Mengembalikan seluruh todo yang tersimpan di memory.

Response `200 OK`:

```json
[
  { "id": 1, "text": "Belajar ReactJS", "completed": false }
]
```

#### POST /todos

Menambahkan todo baru. `id` di-generate otomatis (auto-increment), `completed`
default `false`.

Request body:

```json
{ "text": "Belajar ReactJS" }
```

Response `201 Created`:

```json
{ "id": 1, "text": "Belajar ReactJS", "completed": false }
```

#### PUT /todos/{id}

Memperbarui todo tertentu. Kedua field opsional, sehingga endpoint ini bisa dipakai
untuk mengubah teks, menandai selesai, atau keduanya (partial update).

Request body (semua opsional):

```json
{ "text": "Belajar FastAPI", "completed": true }
```

Response `200 OK`: objek todo setelah diperbarui.
Response `404 Not Found` bila `id` tidak ditemukan.

#### DELETE /todos/{id}

Menghapus todo tertentu.

Response `204 No Content` (tanpa body) bila berhasil.
Response `404 Not Found` bila `id` tidak ditemukan.

### Ringkasan Endpoint

| Method | Path          | Auth | Keterangan                          |
| ------ | ------------- | ---- | ----------------------------------- |
| POST   | `/login`      | -    | Login, mengembalikan JWT            |
| GET    | `/todos`      | Ya   | Daftar semua todo                   |
| POST   | `/todos`      | Ya   | Tambah todo baru                    |
| PUT    | `/todos/{id}` | Ya   | Update teks dan/atau status selesai |
| DELETE | `/todos/{id}` | Ya   | Hapus todo                          |

### Contoh dengan cURL

```bash
# 1. Login dan simpan token
TOKEN=$(curl -s -X POST http://localhost:8000/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"test@test.com","password":"123456"}' | python -c "import sys,json;print(json.load(sys.stdin)['access_token'])")

# 2. Tambah todo
curl -X POST http://localhost:8000/todos \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"text":"Belajar ReactJS"}'

# 3. Lihat semua todo
curl http://localhost:8000/todos -H "Authorization: Bearer $TOKEN"

# 4. Tandai selesai
curl -X PUT http://localhost:8000/todos/1 \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"completed":true}'

# 5. Hapus
curl -X DELETE http://localhost:8000/todos/1 -H "Authorization: Bearer $TOKEN"
```

### Catatan Implementasi Backend (`backend/main.py`)

- **Validasi otomatis** lewat Pydantic model (`LoginRequest`, `TodoCreate`,
  `TodoUpdate`, `Todo`) - input/output tervalidasi dan terdokumentasi tanpa kode manual.
- **Autentikasi terpusat** pada dependency `get_current_user`. Dipasang via
  `Depends` di setiap endpoint `/todos`, sehingga logika verifikasi token tidak
  diulang-ulang dan mudah diuji.
- **CORS** diaktifkan agar frontend (port 5173) dapat mengakses backend (port 8000).
- **Penanganan error** memakai `HTTPException` dengan status code yang sesuai
  (401, 403, 404) alih-alih mengembalikan 200 untuk semua kasus.

---

## Struktur & Logika Frontend

```
frontend/src
├── main.jsx            # Titik masuk React, me-render <App />
├── App.jsx             # Routing + proteksi route (RequireAuth)
├── api/client.js       # Instance axios + interceptor token & error
└── pages
    ├── Login.jsx       # Halaman login
    └── Todos.jsx       # Halaman daftar todo (CRUD + filter)
```

### `api/client.js` - lapisan komunikasi terpusat

Satu instance axios dipakai seluruh aplikasi agar penanganan token dan error tidak
tersebar.

- **Request interceptor**: otomatis membaca `token` dari `localStorage` dan
  menyisipkannya ke header `Authorization: Bearer <token>` pada setiap request.
  Komponen cukup memanggil `client.get("/todos")` tanpa mengurus header.
- **Response interceptor**: bila server membalas `401`, token dihapus dan user
  diarahkan kembali ke `/login` (auto-logout saat sesi habis).

### `App.jsx` - routing dan proteksi halaman

- `RequireAuth` membungkus halaman terproteksi: jika tidak ada token di
  `localStorage`, user dialihkan ke `/login`.
- Route: `/login` (publik), `/` (Todos, terproteksi), dan `*` (fallback ke `/`).
- Proteksi ini untuk pengalaman pengguna; keamanan sebenarnya tetap dijaga backend.

### `Login.jsx` - autentikasi

- Form controlled untuk email dan password.
- Saat submit: `POST /login` -> simpan `access_token` ke `localStorage` ->
  redirect ke `/`.
- Jika gagal, menampilkan pesan error tanpa berpindah halaman.

### `Todos.jsx` - inti CRUD

- Memuat data via `GET /todos` saat halaman dibuka (`useEffect`).
- Operasi: tambah (`POST`), edit teks inline (`PUT`), toggle selesai (`PUT`),
  hapus (`DELETE`). Setiap aksi memanggil ulang `load()` agar tampilan selalu
  sinkron dengan server.
- **Filter** (Semua / Completed / Not Completed) dilakukan di sisi klien terhadap
  data yang sudah dimuat.
- Tombol logout menghapus token dan kembali ke `/login`.

---

## Keputusan Desain

- **Penyimpanan di memory**: sesuai ketentuan soal, data todo disimpan dalam list
  Python. Konsekuensinya data hilang saat server restart - ini disengaja dan cukup
  untuk lingkup tes.
- **JWT stateless**: server tidak menyimpan sesi; seluruh informasi ada di token.
  Sederhana dan sesuai kebutuhan, dengan masa berlaku token yang dibatasi.
- **Refetch setelah mutasi**: dipilih demi kesederhanaan dan minim bug. Untuk
  aplikasi skala besar, state lokal dapat diperbarui langsung atau memakai pustaka
  seperti React Query untuk mengurangi jumlah request.
- **Pemisahan tanggung jawab**: komunikasi API dipusatkan di `client.js`, routing di
  `App.jsx`, dan setiap halaman fokus pada satu tampilan - memudahkan pembacaan dan
  pengembangan lanjutan.
- **Hal yang akan ditambah untuk produksi**: `SECRET_KEY` dari environment variable,
  hashing password (mis. bcrypt) bila ada user sungguhan, validasi input lebih ketat,
  serta pembatasan `allow_origins` CORS ke domain tertentu.
```
