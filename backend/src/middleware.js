// Menyediakan pemeriksaan login, token CSRF, dan penanganan upload gambar.
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import multer from "multer";
import { fileTypeFromBuffer } from "file-type";

// Memastikan rute privat hanya bisa dipakai oleh pengguna yang sudah login.
export function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ message: "Silakan masuk terlebih dahulu." });
  }
  next();
}

// Memeriksa token pada setiap request yang mengubah data.
export function requireCsrf(req, res, next) {
  const token = req.get("x-csrf-token");
  if (!req.session.csrfToken || token !== req.session.csrfToken) {
    return res.status(403).json({ message: "Sesi keamanan tidak valid. Muat ulang halaman." });
  }
  next();
}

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
