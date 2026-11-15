// Menyimpan alamat API dan helper request yang dipakai semua halaman.
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

let csrfToken = "";
//let adalah variable yang nilainya bisa diubah, sedangkan const nilainya tetap. Di sini kita menggunakan let karena nilai csrfToken akan diperbarui setiap kali menerima respons dari server.

// Mengirim request bersama cookie sesi dan token CSRF untuk perubahan data.
export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData)) headers["Content-Type"] = "application/json";
  if (options.method && options.method !== "GET") headers["x-csrf-token"] = csrfToken;
  // Fungsi ini mengirimkan permintaan ke server dengan path tertentu dan opsi tambahan. Jika metode permintaan bukan GET, maka token CSRF akan ditambahkan ke header. Fungsi ini juga menangani respons dari server, termasuk pembaruan token CSRF jika ada, dan melemparkan error jika permintaan gagal.

  const response = await fetch(`${API_URL}/api${path}`, {
    ...options,
    headers,
    credentials: "include"
  });
  // Fungsi fetch digunakan untuk mengirim permintaan HTTP ke server. URL dibentuk dengan menggabungkan API_URL, "/api", dan path yang diberikan. Opsi tambahan seperti headers dan credentials juga disertakan dalam permintaan.

  const result = response.status === 204 ? {} : await response.json();
  if (!response.ok) throw new Error(result.message || "Permintaan gagal.");
  if (result.csrfToken) csrfToken = result.csrfToken;
  return result;
  // Fungsi ini memeriksa status respons. Jika statusnya 204 (No Content), maka result akan menjadi objek kosong. Jika respons tidak berhasil, fungsi akan melemparkan error dengan pesan yang sesuai. Jika respons berhasil dan mengandung token CSRF baru, token tersebut akan diperbarui. Akhirnya, fungsi mengembalikan hasil dari respons.
}


// Mengubah path upload lokal menjadi URL yang bisa ditampilkan browser.
export function imageUrl(path) {
  if (!path) return "";
  return path.startsWith("/uploads/") ? `${API_URL}${path}` : path;
}
// Fungsi imageUrl digunakan untuk mengubah path gambar lokal menjadi URL yang dapat diakses oleh browser. Jika path dimulai dengan "/uploads/", maka URL akan dibentuk dengan menggabungkan API_URL dan path tersebut. Jika path tidak valid atau kosong, fungsi akan mengembalikan string kosong.
