import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import ConfirmDialog from "./components/ConfirmDialog.jsx";
import TopBar from "./components/TopBar.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import FeedPage from "./pages/FeedPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import PublicProfilePage from "./pages/PublicProfilePage.jsx";
import SecurityPage from "./pages/SecurityPage.jsx";
import { api } from "./lib/api.js";

// Menampilkan profil anggota berdasarkan ID dari alamat URL.
function PublicProfileRoute({ currentUser, onEditProfile, onNotice, initialTab }) {
  const { userId } = useParams();
  const navigate = useNavigate();

  return (
    <PublicProfilePage
      userId={userId ?? currentUser.id}
      currentUser={currentUser}
      initialTab={initialTab}
      onEditProfile={onEditProfile}
      onViewProfile={(nextUserId) => navigate(`/profile/${nextUserId}`)}
      onNotice={onNotice}
    />
  );
}

// Mengatur sesi, navigasi halaman, dan tampilan utama aplikasi.
export default function App() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authPage, setAuthPage] = useState("login");
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const noticeTimer = useRef(null);

  // Memulihkan sesi ketika halaman dibuka ulang dan meminta token CSRF.
  useEffect(() => {
    Promise.all([api("/csrf"), api("/auth/me")])
      .then(([, result]) => setUser(result.user))
      .catch(() => {
        setNotice("Tidak dapat terhubung ke server. Pastikan backend berjalan.");
        setNoticeType("error");
      })
      .finally(() => setLoading(false));

    return () => window.clearTimeout(noticeTimer.current);
  }, []);

  // Menampilkan notifikasi sukses atau gagal dan mencegah timer lama menghapus pesan baru.
  const showNotice = useCallback((message, type = "success") => {
    setNotice(message);
    setNoticeType(type);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4000);
  }, []);

  const page = pathname === "/"
    ? "feed"
    : pathname === "/saved"
      ? "saved"
    : pathname === "/profile/edit"
      ? "editProfile"
      : pathname.startsWith("/profile")
        ? "profile"
        : "security";

  // Memetakan menu topbar ke alamat halaman yang sesuai.
  function navigateTo(pageName) {
    const destinations = {
      feed: "/",
      saved: "/saved",
      profile: "/profile",
      editProfile: "/profile/edit",
      security: "/security",
    };
    navigate(destinations[pageName] || "/");
  }

  // Mengakhiri sesi pengguna dan mengarahkan kembali ke halaman login.
  async function logout() {
    setLogoutBusy(true);
    try {
      await api("/auth/logout", { method: "POST" });
      setUser(null);
      navigate("/", { replace: true });
      showNotice("Berhasil keluar dari akun.");
    } catch (error) {
      showNotice(error.message, "error");
    } finally {
      setLogoutConfirmOpen(false);
      setLogoutBusy(false);
    }
  }

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#fafafa] px-4 text-sm text-neutral-500">
        <div className="text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-[#171717] text-xl font-black text-white shadow-lg shadow-[#171717]/20">
            c
          </div>
          Menyiapkan ConnectSpace...
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <AuthPage
        initialPage={authPage}
        notice={notice}
        noticeType={noticeType}
        onNotice={showNotice}
        onAuthenticated={(newUser) => { setUser(newUser); navigate("/", { replace: true }); }}
        onChangePage={setAuthPage}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f7fb] text-[#101018]">
      <TopBar user={user} page={page} onNavigate={navigateTo} onLogout={() => setLogoutConfirmOpen(true)} onNotice={showNotice} />
      <ConfirmDialog
        open={logoutConfirmOpen}
        title="Keluar dari akun?"
        message="Kamu akan keluar dari ConnectSpace. Yakin ingin melanjutkan?"
        confirmLabel="Ya, keluar"
        danger
        busy={logoutBusy}
        onCancel={() => setLogoutConfirmOpen(false)}
        onConfirm={logout}
      />

      {notice && (
        <div
          role={noticeType === "error" ? "alert" : "status"}
          className={`fixed right-4 top-20 z-40 flex max-w-[calc(100%-2rem)] items-center gap-3 rounded-2xl px-4 py-3 text-sm text-white shadow-xl ${
            noticeType === "error" ? "bg-red-700 shadow-red-900/15" : "bg-neutral-950 shadow-neutral-900/15"
          }`}
        >
          <span className={`h-2 w-2 shrink-0 rounded-full ${noticeType === "error" ? "bg-red-200" : "bg-[#d4d4d8]"}`} />
          {notice}
        </div>
      )}

      <Routes>
        <Route
          path="/"
          element={<FeedPage user={user} onNotice={showNotice} onViewProfile={(userId) => navigate(`/profile/${userId}`)} />}
        />
        <Route
          path="/saved"
          element={<PublicProfileRoute currentUser={user} initialTab="saved" onEditProfile={() => navigate("/profile/edit")} onNotice={showNotice} />}
        />
        <Route
          path="/profile"
          element={<PublicProfileRoute currentUser={user} onEditProfile={() => navigate("/profile/edit")} onNotice={showNotice} />}
        />
        <Route
          path="/profile/:userId"
          element={<PublicProfileRoute currentUser={user} onEditProfile={() => navigate("/profile/edit")} onNotice={showNotice} />}
        />
        <Route path="/profile/edit" element={<ProfilePage user={user} onUserChange={setUser} onNotice={showNotice} />} />
        <Route path="/security" element={<SecurityPage onNotice={showNotice} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
// App.jsx mengelola sesi pengguna, navigasi halaman, dan menampilkan halaman utama aplikasi. Ini mencakup autentikasi, notifikasi, dan rute untuk feed, profil publik, pengeditan profil, dan pengaturan keamanan.