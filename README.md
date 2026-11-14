# ConnectSpace

ConnectSpace adalah MVP media sosial internal sesuai PRD. Frontend React + Vite + Tailwind CSS dan backend Express.js berada di folder terpisah. Data disimpan di MySQL.

## Kebutuhan

- Node.js 22 atau lebih baru
- MySQL 8 atau lebih baru

## 1. Hubungkan database MySQL

Backend terhubung ke MySQL lokal pada `localhost:3306` dan database `connectspace`. Isi `DB_USER` dan `DB_PASSWORD` di `backend/.env` sesuai akun MySQL Anda; nilai bawaan adalah user `root` tanpa password.

Jika database `connectspace` dan tabel `users`, `posts`, `likes`, serta `comments` sudah ada, **jangan jalankan schema lagi**. Bila tabelnya belum ada, jalankan `backend/database/schema.sql` satu kali melalui MySQL Workbench atau CLI. Backend otomatis membuat tabel `saved_posts` dan `notifications` saat mulai.
Backend dapat membaca kolom isi komentar yang bernama `content` maupun `comment`, sehingga tetap cocok dengan kedua versi tabel komentar.

## 2. Jalankan backend

```powershell
cd backend
npm install
npm run dev
```

File lokal `backend/.env` sudah disiapkan untuk MySQL `connectspace` di komputer ini. Jika password MySQL Anda berbeda, sesuaikan `DB_PASSWORD`. Jangan membagikan atau mengunggah file `.env`. API berjalan di `http://localhost:4000`.

## 3. Jalankan frontend

Buka terminal baru:

```powershell
cd frontend
npm install
npm run dev
```

Buka alamat Vite `http://localhost:5174`. Port ini dipakai ConnectSpace karena `5173` mungkin digunakan proyek lain.
Frontend mengirim request ke `http://localhost:4000` secara default. Jika alamat frontend berubah, samakan `FRONTEND_URL` di `backend/.env` dengan alamat frontend tersebut, lalu jalankan ulang backend.

## Struktur frontend

- `frontend/src/pages/` berisi halaman login/registrasi, beranda, profil publik, edit profil, dan keamanan akun.
- `frontend/src/components/` berisi komponen bersama seperti topbar, avatar, formulir, dan kartu post.
- `frontend/src/lib/api.js` mengatur request ke backend beserta cookie sesi dan token CSRF.
- Navigasi frontend memakai React Router DOM: `/` untuk beranda, `/saved` untuk postingan tersimpan, `/profile` untuk profil sendiri, `/profile/:userId` untuk profil anggota, `/profile/edit` untuk edit profil, dan `/security` untuk keamanan akun.
- Styling halaman menggunakan kelas Tailwind langsung di JSX.

## Fitur MVP

- Registrasi dengan validasi, hash bcrypt, dan sesi login otomatis.
- Login, logout, dan perlindungan rute berbasis sesi.
- Profil publik anggota dengan foto, bio, dan postingan; edit profil dan penggantian password tersedia terpisah.
- Feed terbaru, post teks/gambar dengan lokasi perkiraan opsional, edit dan hapus post milik sendiri, like toggle, komentar teks/gambar, notifikasi saat post mendapat like atau komentar, dan koleksi post tersimpan.
- Lokasi perkiraan postingan dapat ditambahkan secara manual lewat tombol; komentar dan balasan meminta izin lokasi browser saat dikirim. Koordinat dibulatkan sebelum dikirim ke OpenStreetMap untuk mendapatkan nama tempat. Lokasi tidak dibagikan jika izin ditolak, dan tampilan nama mencantumkan atribusi OpenStreetMap.
- Upload gambar JPG, PNG, GIF, atau WEBP hingga 5 MB serta dukungan URL HTTP/HTTPS.

Cookie sesi menggunakan `httpOnly`, token CSRF diwajibkan untuk request perubahan data, dan query memakai prepared statement.



wwww