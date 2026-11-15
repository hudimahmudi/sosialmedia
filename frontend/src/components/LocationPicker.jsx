import { useState } from "react";
import { LoaderCircle, MapPin, X } from "lucide-react";
import { getCurrentLocationName } from "../lib/location.js";

// Menambahkan nama tempat perkiraan setelah pengguna meminta lokasi dan memberi izin browser.
export default function LocationPicker({ value, onChange, onNotice, disabled = false }) {
  const [loading, setLoading] = useState(false);

  async function getLocation() {
    setLoading(true);
    try {
      onChange(await getCurrentLocationName());
    } catch (error) {
      onNotice(`${error.message} Lokasi tidak ditambahkan.`, "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {value ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f4f4f5] px-3 py-2 text-[11px] font-semibold text-[#262626]">
          <MapPin size={14} />
          <span className="max-w-52 truncate">{value}</span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange("")}
            aria-label="Hapus lokasi"
            className="ml-0.5 rounded-full p-0.5 transition hover:bg-[#e4e4e7] disabled:opacity-50"
          >
            <X size={13} />
          </button>
        </span>
      ) : (
        <button
          type="button"
          disabled={disabled || loading}
          onClick={getLocation}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-transparent px-3 py-2 text-xs font-bold text-[#262626] transition hover:border-[#d4d4d8] hover:bg-[#f4f4f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-50"
        >
          {loading ? <LoaderCircle size={16} className="animate-spin" /> : <MapPin size={16} />}
          {loading ? "Mencari lokasi..." : ""}
        </button>
      )}
      {/* {!value && !loading && (
        <span className="text-[10px] text-neutral-400">Nama tempat perkiraan • OpenStreetMap</span>
      )} */}
    </div>
  );
}
// pada page ini menambahkan nama tempat perkiraan setelah pengguna meminta lokasi dan memberi izin browser. Jika lokasi berhasil diperoleh, nama tempat akan ditampilkan dengan ikon pin lokasi dan tombol untuk menghapus lokasi. Jika terjadi kesalahan saat mendapatkan lokasi, pesan kesalahan akan ditampilkan melalui fungsi `onNotice`.