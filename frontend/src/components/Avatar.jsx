import { imageUrl } from "../lib/api.js";

// Menampilkan foto profil atau inisial sebagai avatar pengganti.
export default function Avatar({ user, size = "h-11 w-11" }) {
  const initials = (user?.name || "CS")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return user?.avatar ? (
    <img
      className={`${size} shrink-0 rounded-full object-cover ring-2 ring-white`}
      src={imageUrl(user.avatar)}
      alt={`Foto ${user.name}`}
    />
  ) : (
    <div className={`${size} grid shrink-0 place-items-center rounded-full bg-[#f4f4f5] text-sm font-bold text-[#171717]`}>
      {initials}
    </div>
  );
}

// pada page ini menampilkan foto profil pengguna jika tersedia, atau menampilkan inisial nama pengguna sebagai avatar pengganti. Ukuran avatar dapat disesuaikan melalui properti `size`.
