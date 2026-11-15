import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { reverseGeocode } from "../lib/location.js";

const isCoordinate = (value) => /^-?\d{1,3}(?:\.\d+)?,\s*-?\d{1,3}(?:\.\d+)?$/.test(value);

// Menampilkan nama tempat dan atribusi OpenStreetMap, termasuk lokasi lama yang tersimpan sebagai koordinat.
export default function LocationName({ location, className = "" }) {
  const [name, setName] = useState(isCoordinate(location) ? "Memuat nama tempat..." : location);

  useEffect(() => {
    let active = true;
    if (!isCoordinate(location)) {
      setName(location);
      return () => { active = false; };
    }

    const [latitude, longitude] = location.split(",").map(Number);
    reverseGeocode(latitude, longitude)
      .then((placeName) => {
        if (active) setName(placeName);
      })
      .catch(() => {
        if (active) setName("Nama lokasi sebelumnya tidak tersedia");
      });

    return () => { active = false; };
  }, [location]);

  return (
    <span className={`inline-flex max-w-full items-center gap-1 ${className}`}>
      <MapPin size={13} className="shrink-0" />
      <span className="max-w-52 truncate">{name}</span>
      <a
        href="/"
        target="_blank"
        rel="noreferrer"
        className="shrink-0 text-[9px] font-medium text-neutral-400 underline decoration-dotted underline-offset-2"
        aria-label="Atribusi OpenStreetMap"
      >
        Jakarta, Indonesia
      </a>
    </span>
  );
}
// pada page ini menampilkan nama tempat berdasarkan koordinat lintang dan bujur yang diberikan. Jika lokasi yang diberikan bukan koordinat, nama tempat akan langsung ditampilkan. Jika lokasi adalah koordinat, fungsi reverse geocoding akan digunakan untuk mendapatkan nama tempat dari layanan eksternal. Nama tempat akan ditampilkan bersama dengan ikon pin lokasi dan atribusi OpenStreetMap.
