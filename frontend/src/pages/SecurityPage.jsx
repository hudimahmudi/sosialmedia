import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import FormField from "../components/FormField.jsx";
import { api } from "../lib/api.js";

// Menyediakan halaman khusus untuk mengelola keamanan akun.
export default function SecurityPage({ onNotice }) {
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });
  const [busy, setBusy] = useState(false);

  // Memverifikasi password lama dan meminta backend mengganti password.
  async function changePassword(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await api("/profile/password", {
        method: "PUT",
        body: JSON.stringify(passwordForm)
      });
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      event.target.reset();
      onNotice(result.message);
    } catch (error) {
      onNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-[760px] px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-7">
        <p className="text-sm font-semibold text-[#171717]">Akun kamu</p>
        <h1 className="mt-1 text-3xl font-black tracking-tight text-neutral-950">Keamanan akun</h1>
        <p className="mt-2 text-sm text-neutral-500">Kelola password untuk menjaga keamanan akunmu.</p>
      </div>

      <form onSubmit={changePassword} className="rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-[0_12px_36px_rgba(30,25,55,.05)] sm:p-7">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#f4f4f5] text-[#171717]">
            <ShieldCheck size={21} />
          </div>
          <div>
            <h2 className="font-bold text-neutral-900">Ubah password</h2>
            <p className="text-xs text-neutral-500">Pilih password baru yang hanya kamu ketahui.</p>
          </div>
        </div>
        <div className="space-y-4">
          <FormField
            label="Password lama"
            type="password"
            value={passwordForm.currentPassword}
            onChange={(value) => setPasswordForm({ ...passwordForm, currentPassword: value })}
            required
          />
          <FormField
            label="Password baru"
            type="password"
            value={passwordForm.newPassword}
            onChange={(value) => setPasswordForm({ ...passwordForm, newPassword: value })}
            minLength={6}
            required
          />
          <FormField
            label="Konfirmasi password baru"
            type="password"
            value={passwordForm.confirmPassword}
            onChange={(value) => setPasswordForm({ ...passwordForm, confirmPassword: value })}
            minLength={6}
            required
          />
        </div>
        <button
          disabled={busy}
          className="mt-6 rounded-full bg-[#171717] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#262626] disabled:cursor-wait disabled:opacity-50"
        >
          {busy ? "Memproses..." : "Ubah password"}
        </button>
      </form>
    </main>
  );
}
// Fungsi SecurityPage menyediakan halaman untuk mengubah password akun pengguna. Pengguna dapat memasukkan password lama, password baru, dan konfirmasi password baru. Setelah mengisi formulir, pengguna dapat menekan tombol "Ubah password" untuk mengirim permintaan ke backend. Jika berhasil, formulir akan direset dan pesan sukses akan ditampilkan. Jika terjadi kesalahan, pesan kesalahan akan ditampilkan melalui fungsi `onNotice`.