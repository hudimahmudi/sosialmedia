import { useState } from "react";
import FormField from "../components/FormField.jsx";
import { api } from "../lib/api.js";

// Mengatur form daftar dan masuk dengan validasi sebelum request dikirim.
export default function AuthPage({ initialPage, notice, noticeType = "success", onNotice, onAuthenticated, onChangePage }) {
  const [mode, setMode] = useState(initialPage);
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Mengirim kredensial ke backend dan memakai sesi hasil registrasi/login.
  async function submit(event) {
    event.preventDefault();
    setError("");
    if (mode === "register" && form.password !== form.confirmPassword) {
      setError("Konfirmasi password belum sama.");
      return;
    }

    setBusy(true);
    try {
      const result = await api(`/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify({ name: form.name, email: form.email, password: form.password })
      });
      onAuthenticated(result.user);
      onNotice(mode === "register" ? "Akun berhasil dibuat. Selamat datang!" : "Berhasil masuk.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  // Mengganti formulir login dan registrasi tanpa memuat ulang halaman.
  function changeMode(nextMode) {
    setMode(nextMode);
    onChangePage(nextMode);
    setError("");
  }

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-[#fafafa] px-4 py-10 sm:px-6 lg:py-16">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#171717]/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-20 h-[30rem] w-[30rem] rounded-full bg-[#71717a]/20 blur-3xl" />
      <div className="relative mx-auto w-full max-w-[440px]">
          <div className="mb-7 text-center">
            <h1 className="text-3xl font-black tracking-[-1.5px]">connect<span className="text-[#171717]">space</span></h1>
            {/* <p className="mt-2 text-sm text-neutral-500">.</p> */}
          </div>
          <div className="rounded-[28px] border border-white bg-white/90 p-7 shadow-[0_24px_80px_rgba(0,0,0,.12)] backdrop-blur sm:p-9">
            <h2 className="text-2xl font-bold tracking-tight text-neutral-950">
              {mode === "login" ? "Selamat datang kembali" : "Buat akun baru"}
            </h2>
            <p className="mt-2 text-sm text-neutral-500">
              {mode === "login" ? "Masuk untuk melihat kabar terbaru." : "Daftar dan langsung bergabung dengan komunitas."}
            </p>
            {(error || notice) && (
              <p
                role="alert"
                className={`mt-5 rounded-xl px-3 py-2 text-sm ${
                  error || noticeType === "error" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
                }`}
              >
                {error || notice}
              </p>
            )}
            <form onSubmit={submit} className="mt-6 space-y-4">
              {mode === "register" && (
                <FormField
                  label="Nama lengkap"
                  value={form.name}
                  onChange={(value) => setForm({ ...form, name: value })}
                  placeholder="Nama kamu"
                  required
                />
              )}
              <FormField
                label="Email"
                type="email"
                value={form.email}
                onChange={(value) => setForm({ ...form, email: value })}
                placeholder="nama@email.com"
                required
              />
              <FormField
                label="Password"
                type="password"
                value={form.password}
                onChange={(value) => setForm({ ...form, password: value })}
                placeholder="Minimal 6 karakter"
                minLength={6}
                required
              />
              {mode === "register" && (
                <FormField
                  label="Konfirmasi password"
                  type="password"
                  value={form.confirmPassword}
                  onChange={(value) => setForm({ ...form, confirmPassword: value })}
                  placeholder="Ulangi password"
                  minLength={6}
                  required
                />
              )}
              <button
                disabled={busy}
                className="mt-2 w-full rounded-full bg-[#171717] py-3.5 text-sm font-bold text-white transition hover:bg-[#262626] disabled:cursor-wait disabled:opacity-50"
              >
                {busy ? "Memproses..." : mode === "login" ? "Masuk" : "Buat akun"}
              </button>
            </form>
            <p className="mt-6 text-center text-sm text-neutral-500">
              {mode === "login" ? "Belum punya akun?" : "Sudah punya akun?"}{" "}
              <button
                className="font-bold text-[#262626] hover:underline"
                onClick={() => changeMode(mode === "login" ? "register" : "login")}
              >
                {mode === "login" ? "Daftar sekarang" : "Masuk"}
              </button>
            </p>
          </div>
          <p className="mt-5 text-center text-xs text-neutral-400">Dengan masuk, kamu setuju untuk berbagi dengan sopan.</p>
      </div>
    </main>
  );
}
// pada page ini mengatur form daftar dan masuk dengan validasi sebelum request dikirim. Pengguna dapat beralih antara mode login dan registrasi tanpa memuat ulang halaman. Jika terjadi kesalahan saat mengirim kredensial ke backend, pesan kesalahan akan ditampilkan. Setelah berhasil masuk atau mendaftar, pengguna akan diarahkan ke halaman utama aplikasi.