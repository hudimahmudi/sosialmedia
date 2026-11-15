import { useState } from "react";
import { Camera } from "lucide-react";
import Avatar from "../components/Avatar.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import FormField from "../components/FormField.jsx";
import { api } from "../lib/api.js";

// Menyediakan formulir untuk mengubah profil dan password akun.
export default function ProfilePage({ user, onUserChange, onNotice }) {
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio || "");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);

  // Menyimpan nama, bio, dan avatar baru pada akun aktif.
  async function saveProfile(event) {
    event.preventDefault();
    setConfirmSaveOpen(true);
  }

  async function confirmSaveProfile() {
    const formData = new FormData();
    formData.append("name", name);
    formData.append("bio", bio);
    formData.append("avatarUrl", avatarUrl);
    if (avatarFile) formData.append("avatar", avatarFile);

    setBusy(true);
    try {
      const result = await api("/profile", { method: "PUT", body: formData });
      onUserChange(result.user);
      setAvatarFile(null);
      setAvatarUrl("");
      onNotice("Profil berhasil diperbarui.", "success");
      setConfirmSaveOpen(false);
    } catch (error) {
      onNotice(error.message, "error");
      setConfirmSaveOpen(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-[760px] px-4 py-8 sm:px-6 sm:py-10">
      <ConfirmDialog
        open={confirmSaveOpen}
        title="Simpan perubahan profil?"
        message="Nama, bio, dan foto profil yang kamu ubah akan diperbarui dan terlihat oleh anggota lain."
        confirmLabel="Ya, simpan"
        busy={busy}
        onCancel={() => setConfirmSaveOpen(false)}
        onConfirm={confirmSaveProfile}
      />
      <div className="mb-7">
        <p className="text-sm font-semibold text-[#171717]">Akun kamu</p>
        <h1 className="mt-1 text-3xl font-black tracking-tight text-neutral-950">Pengaturan profil</h1>
        <p className="mt-2 text-sm text-neutral-500">Kelola informasi yang ditampilkan kepada komunitas.</p>
      </div>

      <form onSubmit={saveProfile} className="rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-[0_12px_36px_rgba(30,25,55,.05)] sm:p-7">
        <div className="mb-7 flex items-center gap-4">
          <Avatar user={user} size="h-16 w-16" />
          <div>
            <p className="font-bold text-neutral-900">Foto profil</p>
            <p className="mt-1 text-xs text-neutral-500">Pilih gambar atau masukkan URL.</p>
          </div>
          <label className="ml-auto grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-neutral-200 text-neutral-600 transition hover:border-[#171717] hover:bg-[#f4f4f5] hover:text-[#262626]" title="Pilih foto">
            <Camera size={18} />
            <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" className="hidden" onChange={(event) => setAvatarFile(event.target.files?.[0] || null)} />
          </label>
        </div>
        {avatarFile && <p className="mb-3 text-xs text-neutral-500">{avatarFile.name}</p>}
        <div className="space-y-4">
          <FormField label="Nama lengkap" value={name} onChange={setName} required />
          <FormField label="URL foto profil" value={avatarUrl} onChange={setAvatarUrl} placeholder="https://contoh.com/foto.jpg" />
          <label className="block text-sm font-semibold text-neutral-700">
            Bio
            <textarea
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              maxLength={300}
              rows={3}
              placeholder="Ceritakan sedikit tentang dirimu..."
              className="mt-2 w-full resize-none rounded-xl border border-neutral-200 px-3 py-2.5 text-sm font-normal outline-none transition focus:border-[#171717] focus:ring-4 focus:ring-[#171717]/10"
            />
          </label>
          <p className="text-right text-xs text-neutral-400">{bio.length}/300</p>
        </div>
        <button disabled={busy} className="mt-5 rounded-full bg-[#171717] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#262626] disabled:opacity-50">
          {busy ? "Menyimpan..." : "Simpan profil"}
        </button>
      </form>
    </main>
  );
}
// pada page ini menyediakan formulir untuk mengubah profil dan password akun. Pengguna dapat memperbarui nama, bio, dan foto profil mereka. Setelah mengisi formulir, pengguna dapat menyimpan perubahan dengan menekan tombol "Simpan profil". Jika terjadi kesalahan saat menyimpan, pesan kesalahan akan ditampilkan melalui fungsi `onNotice`.