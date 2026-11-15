import { useEffect, useRef } from "react";
import { AlertTriangle } from "lucide-react";

// Menampilkan dialog konfirmasi bergaya aplikasi sebelum aksi penting dijalankan.
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Ya, lanjutkan",
  cancelLabel = "Batal",
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}) {
  const cancelButtonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    cancelButtonRef.current?.focus();
    function handleKeyDown(event) {
      if (event.key === "Escape" && !busy) onCancel();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center bg-neutral-950/45 px-4 py-6 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel();
      }}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
        className="w-full max-w-[420px] rounded-3xl border border-white/70 bg-white p-6 shadow-2xl shadow-neutral-950/20 sm:p-7"
      >
        <div className={`mb-5 grid h-12 w-12 place-items-center rounded-2xl ${danger ? "bg-red-50 text-red-600" : "bg-[#f4f4f5] text-[#171717]"}`}>
          <AlertTriangle size={22} />
        </div>
        <h2 id="confirm-dialog-title" className="text-xl font-black tracking-tight text-neutral-950">
          {title}
        </h2>
        <p id="confirm-dialog-message" className="mt-2 text-sm leading-6 text-neutral-600">
          {message}
        </p>
        <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            ref={cancelButtonRef}
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-full border border-neutral-200 px-5 py-2.5 text-sm font-bold text-neutral-700 transition hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`rounded-full px-5 py-2.5 text-sm font-bold text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 ${
              danger
                ? "bg-red-600 hover:bg-red-700 focus-visible:ring-red-500"
                : "bg-[#171717] hover:bg-[#262626] focus-visible:ring-[#171717]"
            }`}
          >
            {busy ? "Memproses..." : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}

// pada page ini menampilkan dialog konfirmasi bergaya aplikasi sebelum aksi penting dijalankan. Dialog ini dapat disesuaikan dengan judul, pesan, label tombol konfirmasi dan batal, serta opsi untuk menandai aksi sebagai berbahaya. Dialog juga menangani fokus tombol dan penutupan dengan tombol Escape atau klik di luar dialog.