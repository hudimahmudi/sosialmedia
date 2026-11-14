// Menyimpan alamat API dan helper request yang dipakai semua halaman.
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

let csrfToken = "";

// Mengirim request bersama cookie sesi dan token CSRF untuk perubahan data.
export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData)) headers["Content-Type"] = "application/json";
  if (options.method && options.method !== "GET") headers["x-csrf-token"] = csrfToken;

  const response = await fetch(`${API_URL}/api${path}`, {
    ...options,
    headers,
    credentials: "include"
  });
  const result = response.status === 204 ? {} : await response.json();
  if (!response.ok) throw new Error(result.message || "Permintaan gagal.");
  if (result.csrfToken) csrfToken = result.csrfToken;
  return result;
}

// Mengubah path upload lokal menjadi URL yang bisa ditampilkan browser.
export function imageUrl(path) {
  if (!path) return "";
  return path.startsWith("/uploads/") ? `${API_URL}${path}` : path;
}
