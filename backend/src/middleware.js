// Menyediakan pemeriksaan login, token CSRF, dan penanganan upload gambar.
import crypto from "node:crypto";
// Modul crypto digunakan untuk menghasilkan UUID acak untuk nama file gambar yang diunggah. Ini bawaan dari node.js jadi gak perlu di instal by:hudi
import fs from "node:fs/promises";
// Modul fs digunakan untuk mengelola file dan direktori secara asinkron. Ini bawaan dari node.js jadi gak perlu diinstal by:hudi
import path from "node:path"; 
// Modul path digunakan untuk mengelola jalur file dan direktori secara aman dan portabel ini bawaan dari node.js jadi gak perlu diinstal by:hudi
import multer from "multer";
// Modul multer digunakan untuk menangani unggahan file dari permintaan HTTP. Ini perlu diinstal via npm by:hudi
import { fileTypeFromBuffer } from "file-type";
// Modul file-type digunakan untuk mendeteksi jenis file dari buffer. Ini perlu diinstal via npm by:hudi

// Memastikan rute privat hanya bisa dipakai oleh pengguna yang sudah login.
export function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ message: "Silakan masuk terlebih dahulu." });
  }
  next();
}
//memastikan bahwa hanya pengguna yang sudah masuk yang dapat mengakses rute privat. Jika pengguna belum masuk, server akan menolak permintaan dengan status 401 (Unauthorized) dan memberikan pesan kesalahan yang sesuai by:hudi

// Memeriksa token pada setiap request yang mengubah data.
export function requireCsrf(req, res, next) {
  const token = req.get("x-csrf-token");
  if (!req.session.csrfToken || token !== req.session.csrfToken) {
    return res.status(403).json({ message: "Sesi keamanan tidak valid. Muat ulang halaman." });
  }
  next();
}
//pada function ini memberikan sebuah proteksi terhadap serangan CSRF (Cross-Site Request Forgery) dengan memeriksa token CSRF yang dikirimkan dalam header permintaan. Jika token tidak valid atau tidak ada, server akan menolak permintaan dengan status 403 (Forbidden) dan memberikan pesan kesalahan yang sesuai by:hudi

// Membatasi file mentah sebelum memvalidasi jenis gambarnya.
export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const allowedMimeTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      return callback(new Error("Format gambar harus JPG, PNG, GIF, atau WEBP."));
    }
    callback(null, true);
  }
});
//pada function ini membatasi ukuran file yang diunggah hingga 5 MB dan hanya menerima satu file per permintaan. Selain itu, hanya format gambar tertentu yang diizinkan (JPG, PNG, GIF, WEBP). Jika file tidak sesuai dengan kriteria ini, server akan menolak unggahan dengan memberikan pesan kesalahan yang sesuai by:hudi

// Memastikan isi file benar-benar gambar, lalu menyimpannya dengan nama acak.
export async function saveImage(file) {
  if (!file) return null;

  const detectedType = await fileTypeFromBuffer(file.buffer);
  const extensions = { jpg: "jpg", png: "png", gif: "gif", webp: "webp" };
  if (!detectedType || !extensions[detectedType.ext]) {
    throw new Error("Berkas yang diunggah bukan gambar yang didukung.");
  }

  const fileName = `${crypto.randomUUID()}.${extensions[detectedType.ext]}`;
  const uploadDirectory = path.resolve("uploads");
  await fs.mkdir(uploadDirectory, { recursive: true });
  await fs.writeFile(path.join(uploadDirectory, fileName), file.buffer);
  return `/uploads/${fileName}`;
}
//pada function ini memeriksa isi file yang diunggah untuk memastikan bahwa itu benar-benar gambar yang didukung. Jika valid, file akan disimpan di direktori "uploads" dengan nama acak yang dihasilkan menggunakan UUID. Jika file tidak valid, server akan melemparkan kesalahan dengan pesan yang sesuai by:hudi

// Menghapus file baru ketika penyimpanan data berikutnya gagal.
export async function removeImage(imagePath) {
  if (!imagePath || !imagePath.startsWith("/uploads/")) return;
  const safeName = path.basename(imagePath);
  try {
    await fs.unlink(path.resolve("uploads", safeName));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
//pada function ini menghapus file gambar yang baru diunggah jika penyimpanan data berikutnya gagal. Ini membantu menjaga kebersihan direktori "uploads" dengan menghapus file yang tidak lagi diperlukan. Jika file tidak ditemukan, kesalahan akan diabaikan, tetapi kesalahan lain akan dilemparkan kembali by:hudi

// Menerima URL gambar hanya melalui protokol HTTP atau HTTPS.
export function validateImageUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}
//pada function ini memvalidasi URL gambar yang diberikan untuk memastikan bahwa itu menggunakan protokol HTTP atau HTTPS. Jika URL valid, fungsi akan mengembalikan string URL yang benar; jika tidak valid, fungsi akan mengembalikan undefined. Jika nilai kosong diberikan, fungsi akan mengembalikan null by:hudi