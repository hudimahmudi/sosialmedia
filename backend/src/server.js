// Menjalankan API ConnectSpace, sesi login, dan endpoint sesuai alur yang ditentukan di frontend.

import "dotenv/config";
// Modul dotenv digunakan untuk memuat variabel lingkungan dari file .env. Ini perlu diinstal via npm
import express from "express"; 
// Modul express digunakan untuk membuat server web dan menangani rute HTTP. Ini perlu diinstal via npm
import cors from "cors";
// Modul cors digunakan untuk mengizinkan permintaan lintas domain dari frontend. Ini perlu diinstal via npm
import session from "express-session";
// Modul express-session digunakan untuk mengelola sesi pengguna di server. Ini perlu diinstal via npm
import MySQLStoreFactory from "express-mysql-session";
// Modul express-mysql-session digunakan untuk menyimpan sesi pengguna di database MySQL. Ini perlu diinstal via npm
import bcrypt from "bcryptjs";
// Modul bcryptjs digunakan untuk meng-hash password pengguna dengan aman. Ini perlu diinstal via npm
import multer from "multer";
// Modul multer digunakan untuk menangani unggahan file dari permintaan HTTP. Ini perlu diinstal via npm
import { db } from "./db.js";
// Modul db digunakan untuk mengakses database MySQL yang sudah dikonfigurasi. Ini adalah modul lokal yang dibuat di file db.js
import {
  imageUpload,
  removeImage,
  requireAuth,
  requireCsrf,
  saveImage,
  validateImageUrl
} from "./middleware.js";
// Modul middleware digunakan untuk menyediakan pemeriksaan login, token CSRF, dan penanganan upload gambar. Ini adalah modul lokal yang dibuat di file middleware.js

const app = express(); // Membuat instance aplikasi Express untuk menangani permintaan HTTP dan rute API.
const port = Number(process.env.PORT || 4000); // Menentukan port server dari variabel lingkungan atau default ke 4000 jika tidak ada.
let commentColumn = "content"; // Menentukan nama kolom untuk konten komentar, default ke "content". Ini dapat diubah jika diperlukan.
const geocodedLocations = new Map(); // Menyimpan lokasi yang sudah di-geocode untuk menghindari permintaan berulang ke layanan geocoding eksternal. Ini menggunakan Map untuk efisiensi pencarian.
let geocodingQueue = Promise.resolve(); // Menyimpan antrian permintaan geocoding untuk memastikan bahwa permintaan dilakukan secara berurutan dan tidak melebihi batas layanan eksternal. Ini menggunakan Promise untuk mengelola urutan eksekusi.
let lastGeocodingRequestAt = 0; // Menyimpan waktu permintaan geocoding terakhir untuk mengatur jeda antara permintaan agar tidak melebihi batas layanan eksternal. Ini menggunakan timestamp dalam milidetik.

// Store sesi memakai konfigurasi koneksi sendiri yang kompatibel dengan driver callback.
const sessionStore = new (MySQLStoreFactory(session))({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "connectspace"
});
// Membuat store sesi menggunakan express-mysql-session dengan konfigurasi koneksi ke database MySQL. Ini memungkinkan penyimpanan sesi pengguna di database untuk menjaga konsistensi dan skalabilitas

// Mengizinkan aplikasi Vite mengirim cookie sesi ke API saat development.
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true
}));
// Mengizinkan permintaan lintas domain dari frontend yang berjalan di Vite, termasuk pengiriman cookie sesi. Ini penting untuk menjaga autentikasi pengguna saat berinteraksi dengan API dari domain yang berbeda
app.use(express.json({ limit: "1mb" })); // Mengizinkan server untuk menerima dan mem-parsing permintaan JSON dengan batas ukuran 1 MB. Ini penting untuk menangani data yang dikirim dari frontend, seperti konten post atau komentar
app.use("/uploads", express.static("uploads", { fallthrough: false })); // Menyajikan file statis dari direktori "uploads" untuk mengakses gambar yang diunggah. Opsi fallthrough: false memastikan bahwa permintaan yang tidak ditemukan akan menghasilkan kesalahan 404, bukan diteruskan ke middleware berikutnya
app.use(session({
  name: "connectspace.sid",
  secret: process.env.SESSION_SECRET || "ubah-secret-ini-sebelum-deploy",
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    maxAge: 1000 * 60 * 60 * 24 * 7
  }
}));
// Menggunakan middleware express-session untuk mengelola sesi pengguna, termasuk pengaturan nama cookie, secret untuk menandatangani cookie, store untuk menyimpan sesi di database, dan pengaturan cookie seperti httpOnly, sameSite, secure, dan maxAge. Ini penting untuk menjaga keamanan dan konsistensi sesi pengguna di seluruh permintaan

// Membuat token keamanan untuk formulir sebelum pengguna mengirim perubahan.
app.get("/api/csrf", (req, res) => {
  if (!req.session.csrfToken) {
    req.session.csrfToken = cryptoRandomToken();
  }
  res.json({ csrfToken: req.session.csrfToken });
});
// Menyediakan endpoint untuk menghasilkan token CSRF yang unik untuk setiap sesi pengguna. Token ini digunakan untuk melindungi permintaan yang mengubah data dari serangan CSRF. Jika token belum ada di sesi, server akan membuat token baru dan mengembalikannya dalam respons JSON

// Mengembalikan informasi akun aktif atau status pengguna sebagai tamu.
app.get("/api/auth/me", (req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ user: req.session.user || null });
});
// Menyediakan endpoint untuk mendapatkan informasi akun pengguna yang sedang aktif. Jika pengguna belum login, server akan mengembalikan null. Header Cache-Control: no-store digunakan untuk mencegah penyimpanan respons di cache browser, sehingga selalu mendapatkan data terbaru dari server

// Mengubah koordinat perkiraan menjadi nama tempat memakai layanan OpenStreetMap.
app.post("/api/location/reverse", requireAuth, requireCsrf, async (req, res, next) => {
  const { latitude, longitude } = req.body;
  if (
    typeof latitude !== "number" || !Number.isFinite(latitude) ||
    typeof longitude !== "number" || !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 || Math.abs(longitude) > 180
  ) {
    return res.status(400).json({ message: "Koordinat lokasi tidak valid." });
  }

  try {
    const location = await findPlaceName(
      Number(latitude.toFixed(2)),
      Number(longitude.toFixed(2))
    );
    res.json({ location });
  } catch (error) {
    console.error("OpenStreetMap reverse geocoding gagal:", error.message);
    res.status(502).json({ message: "Nama lokasi tidak dapat ditemukan saat ini. Silakan coba lagi." });
  }
});
// Menyediakan endpoint untuk melakukan reverse geocoding, yaitu mengubah koordinat latitude dan longitude menjadi nama tempat menggunakan layanan OpenStreetMap. Endpoint ini memerlukan autentikasi pengguna dan token CSRF. Jika koordinat tidak valid, server akan mengembalikan status 400 dengan pesan kesalahan. Jika permintaan ke layanan eksternal gagal, server akan mengembalikan status 502 dengan pesan kesalahan yang sesuai

// Mendaftarkan akun baru, menyimpan hash, lalu membuat sesi login otomatis.
app.post("/api/auth/register", requireCsrf, async (req, res, next) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({ message: "Nama harus berisi 2 sampai 100 karakter." });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150) {
      return res.status(400).json({ message: "Masukkan alamat email yang valid." });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password minimal 6 karakter." });
    }
    const [existingUsers] = await db.execute("SELECT id FROM users WHERE email = ?", [email]);
    if (existingUsers.length) {
      return res.status(409).json({ message: "Email tersebut sudah terdaftar." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await db.execute(
      "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
      [name, email, passwordHash]
    );
    const user = { id: result.insertId, name, email, avatar: null, bio: null };
    req.session.regenerate((error) => {
      if (error) return next(error);
      req.session.user = user;
      req.session.csrfToken = cryptoRandomToken();
      req.session.save((saveError) => {
        if (saveError) return next(saveError);
        res.status(201).json({ user, csrfToken: req.session.csrfToken });
      });
    });
  } catch (error) {
    next(error);
  }
});
// Menyediakan endpoint untuk mendaftarkan akun baru. Endpoint ini memvalidasi input nama, email, dan password, memeriksa apakah email sudah terdaftar, meng-hash password menggunakan bcrypt, menyimpan data pengguna baru ke database, dan membuat sesi login otomatis. Jika ada kesalahan selama proses ini, server akan mengembalikan status yang sesuai dengan pesan kesalahan

// verifikasi endpoint login, memeriksa email dan password, lalu membuat sesi login baru.
app.post("/api/auth/login", requireCsrf, async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const [users] = await db.execute(
      "SELECT id, name, email, password, avatar, bio FROM users WHERE email = ?",
      [email]
    );
    if (!users.length || !(await bcrypt.compare(password, users[0].password))) {
      return res.status(401).json({ message: "Email atau password tidak sesuai." });
    }
    const { password: _passwordHash, ...user } = users[0];
    req.session.regenerate((error) => {
      if (error) return next(error);
      req.session.user = user;
      req.session.csrfToken = cryptoRandomToken();
      req.session.save((saveError) => {
        if (saveError) return next(saveError);
        res.json({ user, csrfToken: req.session.csrfToken });
      });
    });
  } catch (error) {
    next(error);
  }
});
// Menyediakan endpoint untuk login pengguna. Endpoint ini memvalidasi email dan password, memeriksa kecocokan dengan data di database menggunakan bcrypt, dan jika berhasil, membuat sesi login baru dengan regenerasi sesi untuk keamanan. Jika login gagal, server akan mengembalikan status 401 dengan pesan kesalahan yang sesuai

// Mengakhiri sesi dan menghapus cookie setelah pengguna keluar.
app.post("/api/auth/logout", requireAuth, requireCsrf, (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie("connectspace.sid", { httpOnly: true, sameSite: "lax" });
    res.json({ message: "Anda sudah keluar." });
  });
});
// Menyediakan endpoint untuk logout pengguna. Endpoint ini memerlukan autentikasi dan token CSRF, menghancurkan sesi pengguna di server, menghapus cookie sesi dari browser, dan mengembalikan respons JSON yang mengonfirmasi bahwa pengguna telah keluar. Jika ada kesalahan saat menghancurkan sesi, server akan meneruskan kesalahan ke middleware penanganan kesalahan

// Menampilkan profil dan post publik anggota tanpa membagikan email atau password.
app.get("/api/users/:id/profile", requireAuth, async (req, res, next) => {
  try {
    if (!/^[1-9]\d*$/.test(req.params.id)) {
      return res.status(400).json({ message: "ID profil tidak valid." });
    }

    const [users] = await db.execute(
      "SELECT id, name, avatar, bio, created_at AS createdAt FROM users WHERE id = ?",
      [req.params.id]
    );
    if (!users.length) return res.status(404).json({ message: "Profil tidak ditemukan." });

    const [posts] = await db.execute(
      `SELECT p.id, p.user_id AS userId, p.content, p.image, p.location, p.created_at AS createdAt,
        u.name, u.avatar, COUNT(DISTINCT l.id) AS likeCount,
        MAX(CASE WHEN l.user_id = ? THEN 1 ELSE 0 END) AS likedByMe,
        MAX(CASE WHEN s.user_id = ? THEN 1 ELSE 0 END) AS savedByMe,
        COUNT(DISTINCT c.id) AS commentCount
       FROM posts p
       JOIN users u ON u.id = p.user_id
       LEFT JOIN likes l ON l.post_id = p.id
       LEFT JOIN saved_posts s ON s.post_id = p.id
       LEFT JOIN comments c ON c.post_id = p.id
       WHERE p.user_id = ?
       GROUP BY p.id, u.id
       ORDER BY p.created_at DESC`,
      [req.session.user.id, req.session.user.id, req.params.id]
    );
    const [comments] = await db.execute(
      `SELECT c.id, c.post_id AS postId, c.parent_comment_id AS parentCommentId,
        c.${commentColumn} AS content, c.image, c.location, c.created_at AS createdAt,
        u.id AS userId, u.name, u.avatar,
        (SELECT COUNT(*) FROM comment_likes cl WHERE cl.comment_id = c.id) AS likeCount,
        EXISTS(SELECT 1 FROM comment_likes cl WHERE cl.comment_id = c.id AND cl.user_id = ?) AS likedByMe
       FROM comments c
       JOIN users u ON u.id = c.user_id
       JOIN posts p ON p.id = c.post_id
       WHERE p.user_id = ?
       ORDER BY c.created_at ASC`,
      [req.session.user.id, req.params.id]
    );
    const commentGroups = new Map();
    for (const comment of comments) {
      const current = commentGroups.get(String(comment.postId)) || [];
      current.push(comment);
      commentGroups.set(String(comment.postId), current);
    }

    res.set("Cache-Control", "no-store");
    res.json({
      user: users[0],
      posts: posts.map((post) => ({
        ...post,
        likeCount: Number(post.likeCount),
        commentCount: Number(post.commentCount),
        likedByMe: Boolean(post.likedByMe),
        savedByMe: Boolean(post.savedByMe),
        comments: commentGroups.get(String(post.id)) || []
      }))
    });
  } catch (error) {
    next(error);
  }
});
// Menyediakan endpoint untuk mengambil profil pengguna tertentu beserta post publik mereka. Endpoint ini memerlukan autentikasi pengguna, memvalidasi ID pengguna, mengambil data profil dan post dari database, serta menghitung jumlah like dan komentar untuk setiap post. Hasilnya dikembalikan dalam format JSON, termasuk informasi apakah post disukai atau disimpan oleh pengguna aktif. Jika profil tidak ditemukan atau terjadi kesalahan, server akan mengembalikan status yang sesuai dengan pesan kesalahan

// Mengambil feed terbaru beserta data like dan komentar setiap post.
app.get("/api/posts", requireAuth, async (req, res, next) => {
  try {
    const [posts] = await db.execute(
      `SELECT p.id, p.user_id AS userId, p.content, p.image, p.location, p.created_at AS createdAt,
        u.name, u.avatar, COUNT(DISTINCT l.id) AS likeCount,
        MAX(CASE WHEN l.user_id = ? THEN 1 ELSE 0 END) AS likedByMe,
        MAX(CASE WHEN s.user_id = ? THEN 1 ELSE 0 END) AS savedByMe,
        COUNT(DISTINCT c.id) AS commentCount
       FROM posts p
       JOIN users u ON u.id = p.user_id
       LEFT JOIN likes l ON l.post_id = p.id
       LEFT JOIN saved_posts s ON s.post_id = p.id
       LEFT JOIN comments c ON c.post_id = p.id
       GROUP BY p.id, u.id
       ORDER BY p.created_at DESC`,
      [req.session.user.id, req.session.user.id]
    );
    const [comments] = await db.execute(
      `SELECT c.id, c.post_id AS postId, c.parent_comment_id AS parentCommentId,
        c.${commentColumn} AS content, c.image, c.location, c.created_at AS createdAt,
        u.id AS userId, u.name, u.avatar,
        (SELECT COUNT(*) FROM comment_likes cl WHERE cl.comment_id = c.id) AS likeCount,
        EXISTS(SELECT 1 FROM comment_likes cl WHERE cl.comment_id = c.id AND cl.user_id = ?) AS likedByMe
       FROM comments c JOIN users u ON u.id = c.user_id
       ORDER BY c.created_at ASC`,
      [req.session.user.id]
    );
    const commentGroups = new Map();
    for (const comment of comments) {
      const current = commentGroups.get(String(comment.postId)) || [];
      current.push(comment);
      commentGroups.set(String(comment.postId), current);
    }
    res.json({
      posts: posts.map((post) => ({
        ...post,
        likeCount: Number(post.likeCount),
        commentCount: Number(post.commentCount),
        likedByMe: Boolean(post.likedByMe),
        savedByMe: Boolean(post.savedByMe),
        comments: commentGroups.get(String(post.id)) || []
      }))
    });
  } catch (error) {
    next(error);
  }
});
// Menyediakan endpoint untuk mengambil feed terbaru yang berisi post dari semua pengguna. Endpoint ini memerlukan autentikasi pengguna, mengambil data post dari database, menghitung jumlah like dan komentar untuk setiap post, serta mengelompokkan komentar berdasarkan post. Hasilnya dikembalikan dalam format JSON, termasuk informasi apakah post disukai atau disimpan oleh pengguna aktif. Jika terjadi kesalahan, server akan mengembalikan status yang sesuai dengan pesan kesalahan

// Mengambil post yang disimpan pengguna, dengan status like dan komentar terbaru.
app.get("/api/saved-posts", requireAuth, async (req, res, next) => {
  try {
    const [posts] = await db.execute(
      `SELECT p.id, p.user_id AS userId, p.content, p.image, p.location, p.created_at AS createdAt,
        u.name, u.avatar, COUNT(DISTINCT l.id) AS likeCount,
        MAX(CASE WHEN l.user_id = ? THEN 1 ELSE 0 END) AS likedByMe,
        1 AS savedByMe, COUNT(DISTINCT c.id) AS commentCount
       FROM saved_posts s
       JOIN posts p ON p.id = s.post_id
       JOIN users u ON u.id = p.user_id
       LEFT JOIN likes l ON l.post_id = p.id
       LEFT JOIN comments c ON c.post_id = p.id
       WHERE s.user_id = ?
       GROUP BY p.id, u.id
       ORDER BY MAX(s.created_at) DESC`,
      [req.session.user.id, req.session.user.id]
    );
    const [comments] = await db.execute(
      `SELECT c.id, c.post_id AS postId, c.parent_comment_id AS parentCommentId,
        c.${commentColumn} AS content, c.image, c.location, c.created_at AS createdAt,
        u.id AS userId, u.name, u.avatar,
        (SELECT COUNT(*) FROM comment_likes cl WHERE cl.comment_id = c.id) AS likeCount,
        EXISTS(SELECT 1 FROM comment_likes cl WHERE cl.comment_id = c.id AND cl.user_id = ?) AS likedByMe
       FROM comments c JOIN users u ON u.id = c.user_id
       JOIN saved_posts s ON s.post_id = c.post_id
       WHERE s.user_id = ?
       ORDER BY c.created_at ASC`,
      [req.session.user.id, req.session.user.id]
    );
    const commentGroups = new Map();
    for (const comment of comments) {
      const current = commentGroups.get(String(comment.postId)) || [];
      current.push(comment);
      commentGroups.set(String(comment.postId), current);
    }
    res.set("Cache-Control", "no-store");
    res.json({
      posts: posts.map((post) => ({
        ...post,
        likeCount: Number(post.likeCount),
        commentCount: Number(post.commentCount),
        likedByMe: Boolean(post.likedByMe),
        savedByMe: true,
        comments: commentGroups.get(String(post.id)) || []
      }))
    });
  } catch (error) {
    next(error);
  }
});
// Menyediakan endpoint untuk mengambil post yang disimpan oleh pengguna aktif. Endpoint ini memerlukan autentikasi pengguna, mengambil data post yang disimpan dari database, menghitung jumlah like dan komentar untuk setiap post, serta mengelompokkan komentar berdasarkan post. Hasilnya dikembalikan dalam format JSON, termasuk informasi apakah post disukai atau disimpan oleh pengguna aktif. Jika terjadi kesalahan, server akan mengembalikan status yang sesuai dengan pesan kesalahan

// Mengambil notifikasi terbaru serta jumlah notifikasi yang belum dibaca.
app.get("/api/notifications", requireAuth, async (req, res, next) => {
  try {
    const [notifications] = await db.execute(
      `SELECT n.id, n.type, n.post_id AS postId, n.read_at AS readAt,
        n.created_at AS createdAt, u.id AS actorId, u.name AS actorName,
        u.avatar AS actorAvatar, p.content AS postContent
       FROM notifications n
       JOIN users u ON u.id = n.actor_id
       JOIN posts p ON p.id = n.post_id
       WHERE n.user_id = ?
       ORDER BY n.created_at DESC
       LIMIT 30`,
      [req.session.user.id]
    );
    const [counts] = await db.execute(
      "SELECT COUNT(*) AS unreadCount FROM notifications WHERE user_id = ? AND read_at IS NULL",
      [req.session.user.id]
    );
    res.set("Cache-Control", "no-store");
    res.json({
      notifications: notifications.map((item) => ({ ...item, read: item.readAt !== null })),
      unreadCount: Number(counts[0].unreadCount)
    });
  } catch (error) {
    next(error);
  }
});
// Menyediakan endpoint untuk mengambil notifikasi terbaru untuk pengguna aktif. Endpoint ini memerlukan autentikasi pengguna, mengambil data notifikasi dari database, menghitung jumlah notifikasi yang belum dibaca, dan mengembalikan hasil dalam format JSON. Setiap notifikasi mencakup informasi tentang jenis notifikasi, ID post terkait, status baca, waktu dibuat, serta informasi tentang pengguna yang melakukan aksi (actor). Jika terjadi kesalahan, server akan mengembalikan status yang sesuai dengan pesan kesalahan

// Menandai notifikasi yang belum dibaca sebagai sudah dibaca.
app.post("/api/notifications/read", requireAuth, requireCsrf, async (req, res, next) => {
  try {
    await db.execute(
      "UPDATE notifications SET read_at = CURRENT_TIMESTAMP WHERE user_id = ? AND read_at IS NULL",
      [req.session.user.id]
    );
    res.json({ message: "Notifikasi ditandai sudah dibaca." });
  } catch (error) {
    next(error);
  }
});
// Menyimpan lokasi yang di-geocode untuk menghindari permintaan berulang ke layanan eksternal.

// Membuat post dengan teks, gambar unggahan, atau URL gambar yang valid.
app.post("/api/posts", requireAuth, requireCsrf, imageUpload.single("image"), async (req, res, next) => {
  let savedImage = null;
  try {
    const content = String(req.body.content || "").trim();
    const imageUrl = validateImageUrl(String(req.body.imageUrl || "").trim());
    const location = parseLocation(req.body.location);
    if (location === undefined) {
      return res.status(400).json({ message: "Format lokasi tidak valid." });
    }
    if (imageUrl === undefined) {
      return res.status(400).json({ message: "URL gambar harus menggunakan HTTP atau HTTPS." });
    }
    if (content.length > 5000) {
      return res.status(400).json({ message: "Isi post maksimal 5.000 karakter." });
    }
    savedImage = req.file ? await saveImage(req.file) : imageUrl;
    if (!content && !savedImage) {
      return res.status(400).json({ message: "Tuliskan sesuatu atau tambahkan gambar." });
    }
    const [result] = await db.execute(
      "INSERT INTO posts (user_id, content, image, location) VALUES (?, ?, ?, ?)",
      [req.session.user.id, content || null, savedImage, location]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    await removeImage(savedImage);
    next(error);
  }
});
// Menyediakan endpoint untuk membuat post baru. Endpoint ini memerlukan autentikasi pengguna dan token CSRF, serta dapat menangani unggahan gambar menggunakan multer. Input konten, URL gambar, dan lokasi divalidasi sebelum disimpan ke database. Jika berhasil, server mengembalikan ID post baru dalam respons JSON. Jika terjadi kesalahan, server akan menghapus gambar yang diunggah (jika ada) dan meneruskan kesalahan ke middleware penanganan kesalahan

// Memperbarui teks atau gambar post hanya jika post dimiliki pengguna aktif.
app.put("/api/posts/:id", requireAuth, requireCsrf, imageUpload.single("image"), async (req, res, next) => {
  let savedImage = null;
  try {
    const content = String(req.body.content || "").trim();
    const imageUrl = validateImageUrl(String(req.body.imageUrl || "").trim());
    const removeCurrentImage = req.body.removeCurrentImage === "true";
    if (imageUrl === undefined) {
      return res.status(400).json({ message: "URL gambar harus menggunakan HTTP atau HTTPS." });
    }
    if (content.length > 5000) {
      return res.status(400).json({ message: "Isi post maksimal 5.000 karakter." });
    }

    const [posts] = await db.execute(
      "SELECT image FROM posts WHERE id = ? AND user_id = ?",
      [req.params.id, req.session.user.id]
    );
    if (!posts.length) {
      return res.status(403).json({ message: "Post tidak ditemukan atau bukan milik Anda." });
    }

    savedImage = req.file ? await saveImage(req.file) : null;
    const image = savedImage || imageUrl || (removeCurrentImage ? null : posts[0].image);
    if (!content && !image) {
      await removeImage(savedImage);
      return res.status(400).json({ message: "Post harus berisi teks atau gambar." });
    }

    await db.execute(
      "UPDATE posts SET content = ?, image = ? WHERE id = ? AND user_id = ?",
      [content || null, image, req.params.id, req.session.user.id]
    );
    if (posts[0].image && posts[0].image !== image) {
      try {
        await removeImage(posts[0].image);
      } catch (cleanupError) {
        console.error("Post berhasil diperbarui, tetapi gambar lama gagal dihapus:", cleanupError);
      }
    }
    res.json({ message: "Post berhasil diperbarui." });
  } catch (error) {
    await removeImage(savedImage);
    next(error);
  }
});
// Menyediakan endpoint untuk memperbarui post yang dimiliki oleh pengguna aktif. Endpoint ini memerlukan autentikasi pengguna, token CSRF, dan dapat menangani unggahan gambar. Input konten, URL gambar, dan opsi penghapusan gambar divalidasi sebelum diperbarui di database. Jika berhasil, server mengembalikan pesan konfirmasi dalam respons JSON. Jika terjadi kesalahan, server akan menghapus gambar yang diunggah (jika ada) dan meneruskan kesalahan ke middleware penanganan kesalahan

// Melindungi penghapusan post dengan pemeriksaan pemilik di sisi server.
app.delete("/api/posts/:id", requireAuth, requireCsrf, async (req, res, next) => {
  try {
    const [result] = await db.execute(
      "DELETE FROM posts WHERE id = ? AND user_id = ?",
      [req.params.id, req.session.user.id]
    );
    if (!result.affectedRows) {
      return res.status(403).json({ message: "Post tidak ditemukan atau bukan milik Anda." });
    }
    res.json({ message: "Post berhasil dihapus." });
  } catch (error) {
    next(error);
  }
});
// Menyediakan endpoint untuk menghapus post yang dimiliki oleh pengguna aktif. Endpoint ini memerlukan autentikasi pengguna dan token CSRF, serta memeriksa apakah post tersebut benar-benar dimiliki oleh pengguna sebelum dihapus dari database. Jika berhasil, server mengembalikan pesan konfirmasi dalam respons JSON. Jika post tidak ditemukan atau bukan milik pengguna, server akan mengembalikan status 403 dengan pesan kesalahan yang sesuai. Jika terjadi kesalahan lain, server akan meneruskan kesalahan ke middleware penanganan kesalahan

// Mengubah like menjadi aktif atau nonaktif dengan constraint unik di database.
app.post("/api/posts/:id/like", requireAuth, requireCsrf, async (req, res, next) => {
  try {
    const [posts] = await db.execute("SELECT id, user_id AS userId FROM posts WHERE id = ?", [req.params.id]);
    if (!posts.length) return res.status(404).json({ message: "Post tidak ditemukan." });
    const [existing] = await db.execute(
      "SELECT id FROM likes WHERE user_id = ? AND post_id = ?",
      [req.session.user.id, req.params.id]
    );
    if (existing.length) {
      await db.execute("DELETE FROM likes WHERE user_id = ? AND post_id = ?", [
        req.session.user.id, req.params.id
      ]);
      return res.json({ liked: false });
    }
    const [result] = await db.execute("INSERT IGNORE INTO likes (user_id, post_id) VALUES (?, ?)", [
      req.session.user.id, req.params.id
    ]);
    if (result.affectedRows && String(posts[0].userId) !== String(req.session.user.id)) {
      await db.execute(
        "INSERT INTO notifications (user_id, actor_id, post_id, type) VALUES (?, ?, ?, 'like')",
        [posts[0].userId, req.session.user.id, req.params.id]
      );
    }
    res.json({ liked: true });
  } catch (error) {
    next(error);
  }
});
// Menyediakan endpoint untuk mengaktifkan atau menonaktifkan like pada post. Endpoint ini memerlukan autentikasi pengguna dan token CSRF, serta memeriksa apakah post tersebut ada di database. Jika pengguna sudah menyukai post, like akan dihapus; jika belum, like akan ditambahkan. Jika like berhasil ditambahkan dan post bukan milik pengguna aktif, notifikasi akan dibuat untuk pemilik post. Hasilnya dikembalikan dalam format JSON yang menunjukkan status like saat ini. Jika terjadi kesalahan, server akan meneruskan kesalahan ke middleware penanganan kesalahan

// Menyimpan atau menghapus post dari koleksi pribadi pengguna.
app.post("/api/posts/:id/save", requireAuth, requireCsrf, async (req, res, next) => {
  try {
    const [existing] = await db.execute(
      "SELECT id FROM saved_posts WHERE user_id = ? AND post_id = ?",
      [req.session.user.id, req.params.id]
    );
    if (existing.length) {
      await db.execute("DELETE FROM saved_posts WHERE user_id = ? AND post_id = ?", [
        req.session.user.id, req.params.id
      ]);
      return res.json({ saved: false });
    }

    const [posts] = await db.execute("SELECT id FROM posts WHERE id = ?", [req.params.id]);
    if (!posts.length) return res.status(404).json({ message: "Post tidak ditemukan." });
    await db.execute("INSERT IGNORE INTO saved_posts (user_id, post_id) VALUES (?, ?)", [
      req.session.user.id, req.params.id
    ]);
    res.json({ saved: true });
  } catch (error) {
    next(error);
  }
});
// Menyediakan endpoint untuk menyimpan atau menghapus post dari koleksi pribadi pengguna. Endpoint ini memerlukan autentikasi pengguna dan token CSRF, serta memeriksa apakah post tersebut ada di database. Jika post sudah disimpan, akan dihapus; jika belum, akan ditambahkan ke koleksi. Hasilnya dikembalikan dalam format JSON yang menunjukkan status simpan saat ini. Jika terjadi kesalahan, server akan meneruskan kesalahan ke middleware penanganan kesalahan

// Membuat komentar teks atau gambar, lalu menautkannya ke post dan akun aktif.
app.post("/api/posts/:id/comments", requireAuth, requireCsrf, imageUpload.single("image"), async (req, res, next) => {
  let savedImage = null;
  try {
    const content = String(req.body.content || "").trim();
    const imageUrl = validateImageUrl(String(req.body.imageUrl || "").trim());
    const location = parseLocation(req.body.location);
    if (location === undefined) {
      return res.status(400).json({ message: "Format lokasi tidak valid." });
    }
    if (imageUrl === undefined) {
      return res.status(400).json({ message: "URL gambar harus menggunakan HTTP atau HTTPS." });
    }
    if (content.length > 2000) {
      return res.status(400).json({ message: "Komentar maksimal 2.000 karakter." });
    }
    const rawParentId = String(req.body.parentCommentId || "").trim();
    if (rawParentId && !/^[1-9]\d*$/.test(rawParentId)) {
      return res.status(400).json({ message: "ID komentar balasan tidak valid." });
    }
    savedImage = req.file ? await saveImage(req.file) : imageUrl;
    if (!content && !savedImage) {
      return res.status(400).json({ message: "Komentar harus berisi teks atau gambar." });
    }
    const [posts] = await db.execute("SELECT id, user_id AS userId FROM posts WHERE id = ?", [req.params.id]);
    if (!posts.length) {
      await removeImage(req.file ? savedImage : null);
      return res.status(404).json({ message: "Post tidak ditemukan." });
    }
    if (rawParentId) {
      const [parents] = await db.execute(
        "SELECT id FROM comments WHERE id = ? AND post_id = ?",
        [rawParentId, req.params.id]
      );
      if (!parents.length) {
        await removeImage(req.file ? savedImage : null);
        return res.status(404).json({ message: "Komentar yang ingin dibalas tidak ditemukan." });
      }
    }
    await db.execute(
      `INSERT INTO comments (post_id, user_id, parent_comment_id, ${commentColumn}, image, location) VALUES (?, ?, ?, ?, ?, ?)`,
      [req.params.id, req.session.user.id, rawParentId || null, content || null, savedImage, location]
    );
    if (String(posts[0].userId) !== String(req.session.user.id)) {
      await db.execute(
        "INSERT INTO notifications (user_id, actor_id, post_id, type) VALUES (?, ?, ?, 'comment')",
        [posts[0].userId, req.session.user.id, req.params.id]
      );
    }
    res.status(201).json({ message: "Komentar berhasil dikirim." });
  } catch (error) {
    await removeImage(req.file ? savedImage : null);
    next(error);
  }
});
// Menyediakan endpoint untuk membuat komentar pada post tertentu. Endpoint ini memerlukan autentikasi pengguna, token CSRF, dan dapat menangani unggahan gambar. Input konten, URL gambar, lokasi, dan ID komentar balasan divalidasi sebelum disimpan ke database. Jika berhasil, server mengembalikan pesan konfirmasi dalam respons JSON. Jika terjadi kesalahan, server akan menghapus gambar yang diunggah (jika ada) dan meneruskan kesalahan ke middleware penanganan kesalahan

// Mengaktifkan atau membatalkan like pada komentar milik post yang valid.
app.post("/api/comments/:id/like", requireAuth, requireCsrf, async (req, res, next) => {
  try {
    const [comments] = await db.execute(
      "SELECT id FROM comments WHERE id = ?",
      [req.params.id]
    );
    if (!comments.length) return res.status(404).json({ message: "Komentar tidak ditemukan." });

    const [existing] = await db.execute(
      "SELECT id FROM comment_likes WHERE user_id = ? AND comment_id = ?",
      [req.session.user.id, req.params.id]
    );
    if (existing.length) {
      await db.execute("DELETE FROM comment_likes WHERE user_id = ? AND comment_id = ?", [
        req.session.user.id, req.params.id
      ]);
      return res.json({ liked: false });
    }
    await db.execute("INSERT IGNORE INTO comment_likes (user_id, comment_id) VALUES (?, ?)", [
      req.session.user.id, req.params.id
    ]);
    res.json({ liked: true });
  } catch (error) {
    next(error);
  }
});
// Menyediakan endpoint untuk mengaktifkan atau menonaktifkan like pada komentar. Endpoint ini memerlukan autentikasi pengguna dan token CSRF, serta memeriksa apakah komentar tersebut ada di database. Jika pengguna sudah menyukai komentar, like akan dihapus; jika belum, like akan ditambahkan. Hasilnya dikembalikan dalam format JSON yang menunjukkan status like saat ini. Jika terjadi kesalahan, server akan meneruskan kesalahan ke middleware penanganan kesalahan

// Memperbarui teks komentar hanya jika komentar tersebut milik akun aktif.
app.put("/api/comments/:id", requireAuth, requireCsrf, async (req, res, next) => {
  try {
    if (!/^[1-9]\d*$/.test(req.params.id)) {
      return res.status(400).json({ message: "ID komentar tidak valid." });
    }

    const content = String(req.body.content || "").trim();
    if (content.length > 2000) {
      return res.status(400).json({ message: "Komentar maksimal 2.000 karakter." });
    }
    const [comments] = await db.execute(
      `SELECT image FROM comments WHERE id = ? AND user_id = ?`,
      [req.params.id, req.session.user.id]
    );
    if (!comments.length) {
      return res.status(404).json({ message: "Komentar tidak ditemukan atau bukan milik Anda." });
    }
    if (!content && !comments[0].image) {
      return res.status(400).json({ message: "Komentar harus berisi teks atau gambar." });
    }

    await db.execute(
      `UPDATE comments SET ${commentColumn} = ? WHERE id = ? AND user_id = ?`,
      [content || null, req.params.id, req.session.user.id]
    );
    res.json({ message: "Komentar berhasil diperbarui." });
  } catch (error) {
    next(error);
  }
});
// Menyediakan endpoint untuk memperbarui komentar yang dimiliki oleh pengguna aktif. Endpoint ini memerlukan autentikasi pengguna dan token CSRF, serta memvalidasi ID komentar dan konten baru sebelum diperbarui di database. Jika berhasil, server mengembalikan pesan konfirmasi dalam respons JSON. Jika komentar tidak ditemukan atau bukan milik pengguna, server akan mengembalikan status 404 dengan pesan kesalahan yang sesuai. Jika terjadi kesalahan lain, server akan meneruskan kesalahan ke middleware penanganan kesalahan

// Menghapus komentar hanya jika komentar tersebut milik akun aktif.
app.delete("/api/comments/:id", requireAuth, requireCsrf, async (req, res, next) => {
  try {
    if (!/^[1-9]\d*$/.test(req.params.id)) {
      return res.status(400).json({ message: "ID komentar tidak valid." });
    }
    const [result] = await db.execute(
      "DELETE FROM comments WHERE id = ? AND user_id = ?",
      [req.params.id, req.session.user.id]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ message: "Komentar tidak ditemukan atau bukan milik Anda." });
    }
    res.json({ message: "Komentar berhasil dihapus." });
  } catch (error) {
    next(error);
  }
});
// Menyediakan endpoint untuk menghapus komentar yang dimiliki oleh pengguna aktif. Endpoint ini memerlukan autentikasi pengguna dan token CSRF, serta memvalidasi ID komentar sebelum dihapus dari database. Jika berhasil, server mengembalikan pesan konfirmasi dalam respons JSON. Jika komentar tidak ditemukan atau bukan milik pengguna, server akan mengembalikan status 404 dengan pesan kesalahan yang sesuai. Jika terjadi kesalahan lain, server akan meneruskan kesalahan ke middleware penanganan kesalahan

// Memperbarui nama, bio, serta foto profil pengguna yang sedang login.
app.put("/api/profile", requireAuth, requireCsrf, imageUpload.single("avatar"), async (req, res, next) => {
  let savedAvatar = null;
  try {
    const name = String(req.body.name || "").trim();
    const bio = String(req.body.bio || "").trim();
    const avatarUrl = validateImageUrl(String(req.body.avatarUrl || "").trim());
    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({ message: "Nama harus berisi 2 sampai 100 karakter." });
    }
    if (bio.length > 300) return res.status(400).json({ message: "Bio maksimal 300 karakter." });
    if (avatarUrl === undefined) {
      return res.status(400).json({ message: "URL foto harus menggunakan HTTP atau HTTPS." });
    }
    savedAvatar = req.file ? await saveImage(req.file) : avatarUrl;
    const avatar = savedAvatar || req.session.user.avatar;
    await db.execute("UPDATE users SET name = ?, bio = ?, avatar = ? WHERE id = ?", [
      name, bio || null, avatar, req.session.user.id
    ]);
    req.session.user = { ...req.session.user, name, bio: bio || null, avatar };
    res.json({ user: req.session.user });
  } catch (error) {
    await removeImage(req.file ? savedAvatar : null);
    next(error);
  }
});
// Menyediakan endpoint untuk memperbarui profil pengguna aktif, termasuk nama, bio, dan foto profil. Endpoint ini memerlukan autentikasi pengguna, token CSRF, dan dapat menangani unggahan gambar. Input nama, bio, dan URL foto divalidasi sebelum diperbarui di database. Jika berhasil, server mengembalikan data pengguna yang diperbarui dalam respons JSON. Jika terjadi kesalahan, server akan menghapus gambar yang diunggah (jika ada) dan meneruskan kesalahan ke middleware penanganan kesalahan

// Mengganti password setelah memverifikasi password lama dengan hash database.
app.put("/api/profile/password", requireAuth, requireCsrf, async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    if (!currentPassword || String(newPassword || "").length < 6) {
      return res.status(400).json({ message: "Password baru minimal 6 karakter dan password lama wajib diisi." });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: "Konfirmasi password baru tidak cocok." });
    }
    const [users] = await db.execute("SELECT password FROM users WHERE id = ?", [
      req.session.user.id
    ]);
    if (!users.length || !(await bcrypt.compare(currentPassword, users[0].password))) {
      return res.status(400).json({ message: "Password lama tidak sesuai." });
    }
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await db.execute("UPDATE users SET password = ? WHERE id = ?", [
      passwordHash, req.session.user.id
    ]);
    res.json({ message: "Password berhasil diperbarui." });
  } catch (error) {
    next(error);
  }
});
// Menyediakan endpoint untuk mengganti password pengguna aktif. Endpoint ini memerlukan autentikasi pengguna dan token CSRF, serta memvalidasi password lama, password baru, dan konfirmasi password baru sebelum memperbarui hash password di database. Jika berhasil, server mengembalikan pesan konfirmasi dalam respons JSON. Jika terjadi kesalahan, server akan meneruskan kesalahan ke middleware penanganan kesalahan

// Menampilkan pesan kesalahan upload dan server secara konsisten untuk frontend.
app.use((error, _req, res, _next) => {
  console.error(error);
  if (error instanceof multer.MulterError) {
    return res.status(400).json({ message: "Gambar maksimal berukuran 5 MB." });
  }
  if (error.message?.includes("gambar") || error.message?.includes("Format")) {
    return res.status(400).json({ message: error.message });
  }
  res.status(500).json({ message: "Terjadi kesalahan pada server. Silakan coba lagi." });
});
// Menangani rute yang tidak ditemukan dengan respons 404.

// Memeriksa database sebelum API mulai menerima request.
db.getConnection()
  .then((connection) => {
    connection.release();
    return db.query("SHOW COLUMNS FROM comments");
  })
  .then(async ([columns]) => {
    const columnNames = new Set(columns.map((column) => column.Field));
    if (columnNames.has("content")) {
      commentColumn = "content";
    } else if (columnNames.has("comment")) {
      commentColumn = "comment";
    } else {
      throw new Error("Tabel comments harus memiliki kolom content atau comment.");
    }
    if (!columnNames.has("parent_comment_id")) {
      await db.query(
        "ALTER TABLE comments ADD COLUMN parent_comment_id BIGINT UNSIGNED NULL, ADD KEY idx_comments_parent_created (parent_comment_id, created_at), ADD CONSTRAINT fk_comments_parent FOREIGN KEY (parent_comment_id) REFERENCES comments(id) ON DELETE CASCADE"
      );
    }
    if (!columnNames.has("location")) await db.query("ALTER TABLE comments ADD COLUMN location VARCHAR(255) NULL");
    else await db.query("ALTER TABLE comments MODIFY COLUMN location VARCHAR(255) NULL");
    const [postColumns] = await db.query("SHOW COLUMNS FROM posts");
    if (!postColumns.some((column) => column.Field === "location")) await db.query("ALTER TABLE posts ADD COLUMN location VARCHAR(255) NULL");
    else await db.query("ALTER TABLE posts MODIFY COLUMN location VARCHAR(255) NULL");
    await db.query(
      `CREATE TABLE IF NOT EXISTS comment_likes (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id BIGINT UNSIGNED NOT NULL,
        comment_id BIGINT UNSIGNED NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_comment_likes_user_comment (user_id, comment_id),
        CONSTRAINT fk_comment_likes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_comment_likes_comment FOREIGN KEY (comment_id) REFERENCES comments(id) ON DELETE CASCADE
      ) ENGINE=InnoDB`
    );
    await db.query(
      `CREATE TABLE IF NOT EXISTS saved_posts (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id BIGINT UNSIGNED NOT NULL,
        post_id BIGINT UNSIGNED NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_saved_posts_user_post (user_id, post_id),
        KEY idx_saved_posts_user_created (user_id, created_at),
        CONSTRAINT fk_saved_posts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_saved_posts_post FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
      ) ENGINE=InnoDB`
    );
    await db.query(
      `CREATE TABLE IF NOT EXISTS notifications (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id BIGINT UNSIGNED NOT NULL,
        actor_id BIGINT UNSIGNED NOT NULL,
        post_id BIGINT UNSIGNED NOT NULL,
        type ENUM('like', 'comment') NOT NULL,
        read_at TIMESTAMP NULL DEFAULT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_notifications_user_created (user_id, created_at),
        CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_notifications_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_notifications_post FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
      ) ENGINE=InnoDB`
    );
    app.listen(port, () => console.log(`ConnectSpace API berjalan di http://localhost:${port}`));
  })
  .catch((error) => {
    console.error("Koneksi MySQL gagal:", error.message);
    process.exitCode = 1;
  });
// Menyediakan endpoint untuk memeriksa status server dan koneksi database.  

// Membuat token kriptografis untuk melindungi request yang mengubah data.
function cryptoRandomToken() {
  return globalThis.crypto.randomUUID();
}
// Menyimpan token CSRF di sesi pengguna dan mengirimkannya ke frontend.

// Menerima koordinat lintang-bujur valid dan menyimpannya dengan ketelitian kasar.
function parseLocation(value) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  if (raw.length <= 255 && !raw.includes("\n")) return raw;
  return undefined;
}
// Memvalidasi dan menyimpan lokasi yang diberikan oleh pengguna, memastikan panjangnya tidak melebihi 255 karakter dan tidak mengandung baris baru. Jika valid, lokasi dikembalikan; jika kosong, dikembalikan null; jika tidak valid, dikembalikan undefined

// Antrikan reverse geocoding agar mematuhi batas penggunaan layanan publik Nominatim.
async function findPlaceName(latitude, longitude) {
  const key = `${latitude},${longitude}`;
  if (geocodedLocations.has(key)) return geocodedLocations.get(key);

  const request = geocodingQueue.then(async () => {
    if (geocodedLocations.has(key)) return geocodedLocations.get(key);
    const delay = Math.max(0, 1000 - (Date.now() - lastGeocodingRequestAt));
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));

    lastGeocodingRequestAt = Date.now();
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("lat", String(latitude));
    url.searchParams.set("lon", String(longitude));
    url.searchParams.set("zoom", "14");
    url.searchParams.set("addressdetails", "1");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    let response;
    try {
      response = await fetch(url, {
        headers: {
          "User-Agent": "ConnectSpace/1.0 (educational social network)",
          "Accept-Language": "id"
        },
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) throw new Error(`Layanan mengembalikan HTTP ${response.status}`);
    const result = await response.json();
    const address = result.address || {};
    const name = result.name ||
      address.neighbourhood ||
      address.suburb ||
      address.city_district ||
      address.city ||
      address.town ||
      address.village ||
      address.municipality ||
      address.county ||
      address.state ||
      result.display_name?.split(",").slice(0, 2).join(",").trim();
    if (!name) throw new Error("Hasil geocoding tidak memiliki nama tempat");

    const placeName = String(name).slice(0, 255);
    geocodedLocations.set(key, placeName);
    return placeName;
  });
  geocodingQueue = request.catch(() => undefined);
  return request;
}
// Fungsi ini melakukan reverse geocoding untuk menemukan nama tempat berdasarkan koordinat lintang dan bujur yang diberikan. Hasilnya disimpan dalam cache untuk menghindari permintaan berulang ke layanan eksternal. Fungsi ini juga memastikan bahwa permintaan ke layanan geocoding dilakukan dengan jeda minimal 1 detik untuk mematuhi batas penggunaan layanan publik Nominatim. Jika berhasil, nama tempat dikembalikan; jika gagal, kesalahan akan dilemparkan
