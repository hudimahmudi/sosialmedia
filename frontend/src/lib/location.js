import { api } from "./api.js";

// Meminta nama tempat berdasarkan koordinat perkiraan melalui backend.
export async function reverseGeocode(latitude, longitude) {
  const result = await api("/location/reverse", {
    method: "POST",
    body: JSON.stringify({ latitude, longitude }),
  });
  return result.location;
}
// Fungsi reverseGeocode digunakan untuk meminta nama tempat berdasarkan koordinat lintang dan bujur yang diberikan. Fungsi ini mengirimkan permintaan POST ke endpoint "/location/reverse" di backend dengan menyertakan koordinat dalam format JSON. Hasil dari respons akan berisi nama tempat yang sesuai dengan koordinat tersebut.

// Mengambil lokasi perkiraan setelah tindakan pengguna dan mengubahnya menjadi nama tempat.
export function getCurrentLocationName() {
  if (!navigator.geolocation) {
    return Promise.reject(new Error("Browser ini tidak mendukung fitur lokasi."));
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          resolve(await reverseGeocode(
            Number(coords.latitude.toFixed(2)),
            Number(coords.longitude.toFixed(2))
          ));
        } catch (error) {
          reject(error);
        }
      },
      (error) => {
        const message = error.code === error.PERMISSION_DENIED
          ? "Izin lokasi ditolak."
          : error.code === error.POSITION_UNAVAILABLE
            ? "Lokasi tidak tersedia saat ini."
            : "Permintaan lokasi melewati batas waktu.";
        reject(new Error(message));
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  });
}
// Fungsi getCurrentLocationName digunakan untuk mengambil lokasi perkiraan pengguna melalui API Geolocation browser. Jika browser tidak mendukung fitur ini, fungsi akan menolak dengan pesan kesalahan. Jika berhasil mendapatkan koordinat, fungsi akan memanggil reverseGeocode untuk mengubah koordinat menjadi nama tempat. Jika terjadi kesalahan saat mendapatkan lokasi, fungsi akan menolak dengan pesan kesalahan yang sesuai berdasarkan kode kesalahan yang diterima dari API Geolocation.