import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, House, LogOut, Pencil, ShieldCheck, UserRound } from "lucide-react";
import Avatar from "./Avatar.jsx";
import { api } from "../lib/api.js";

// Menampilkan identitas aplikasi dan navigasi utama pada topbar.
export default function TopBar({ user, page, onNavigate, onLogout, onNotice }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const menuRef = useRef(null);
  const notificationsRef = useRef(null);

  // Memperbarui notifikasi secara berkala agar aktivitas terbaru segera terlihat.
  useEffect(() => {
    let active = true;
    async function loadNotifications() {
      try {
        const result = await api("/notifications");
        if (!active) return;
        setNotifications(result.notifications);
        setUnreadCount(result.unreadCount);
      } catch (error) {
        if (active) onNotice(error.message, "error");
      }
    }

    loadNotifications();
    const interval = window.setInterval(loadNotifications, 30000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [user.id, onNotice]);

  // Menutup menu ketika pengguna menekan area di luar menu atau tombol Escape.
  useEffect(() => {
    function handlePointerDown(event) {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
      if (!notificationsRef.current?.contains(event.target)) setNotificationsOpen(false);
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setNotificationsOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Menutup menu sebelum berpindah halaman.
  function navigateTo(nextPage) {
    setMenuOpen(false);
    setNotificationsOpen(false);
    onNavigate(nextPage);
  }

  async function toggleNotifications() {
    const willOpen = !notificationsOpen;
    setNotificationsOpen(willOpen);
    if (!willOpen || unreadCount === 0) return;
    try {
      await api("/notifications/read", { method: "POST" });
      setNotifications((current) => current.map((item) => ({ ...item, read: true })));
      setUnreadCount(0);
    } catch (error) {
      onNotice(error.message, "error");
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200/80 bg-white/90 shadow-[0_4px_24px_rgba(30,25,55,.04)] backdrop-blur-xl">
      <div className="mx-auto flex min-h-[68px] max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6 md:h-[76px] md:py-0">
        <div className="flex min-w-0 items-center">
          <button
            className="shrink-0 rounded-lg text-[20px] font-black tracking-[-1.4px] transition hover:opacity-80 sm:text-[25px]"
            onClick={() => navigateTo("feed")}
            aria-label="ConnectSpace, ke beranda"
          >
            connect<span className="text-[#171717]">space</span>
          </button>
        </div>

        <nav className="flex shrink-0 items-center gap-1.5 sm:gap-3" aria-label="Navigasi utama">
          <button
            type="button"
            onClick={() => navigateTo("feed")}
            aria-current={page === "feed" ? "page" : undefined}
            aria-label="Beranda"
            className={`inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] focus-visible:ring-offset-2 sm:px-4 ${
              page === "feed"
                ? "bg-[#f4f4f5] text-[#262626] shadow-sm shadow-[#171717]/10"
                : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
            }`}
          >
            <House size={18} />
            {/* <span>Beranda</span> */}
          </button>

          <div className="relative" ref={notificationsRef}>
            <button
              type="button"
              onClick={toggleNotifications}
              aria-label={`Notifikasi${unreadCount ? `, ${unreadCount} belum dibaca` : ""}`}
              aria-expanded={notificationsOpen}
              className={`relative grid h-10 w-10 place-items-center rounded-xl transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] focus-visible:ring-offset-2 ${
                notificationsOpen ? "bg-[#f4f4f5] text-[#262626]" : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
              }`}
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>
            {notificationsOpen && (
              <div className="absolute right-0 top-full z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl shadow-neutral-900/10">
                <div className="border-b border-neutral-100 px-4 py-3">
                  <p className="text-sm font-bold text-neutral-900">Notifikasi</p>
                </div>
                {notifications.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-neutral-500">Belum ada notifikasi.</p>
                ) : (
                  <div className="max-h-[min(65vh,28rem)] overflow-y-auto">
                    {notifications.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigateTo("feed")}
                        className={`flex w-full items-start gap-3 border-b border-neutral-100 px-4 py-3 text-left transition hover:bg-neutral-50 ${
                          item.read ? "" : "bg-[#fafafa]"
                        }`}
                      >
                        <Avatar user={{ name: item.actorName, avatar: item.actorAvatar }} size="h-9 w-9" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs leading-5 text-neutral-800">
                            <strong>{item.actorName}</strong>{" "}
                            {item.type === "like" ? "menyukai postinganmu." : "mengomentari postinganmu."}
                          </span>
                          {item.postContent && (
                            <span className="mt-0.5 block truncate text-[11px] text-neutral-500">{item.postContent}</span>
                          )}
                          <span className="mt-1 block text-[10px] text-neutral-400">
                            {new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(item.createdAt))}
                          </span>
                        </span>
                        {!item.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#171717]" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((isOpen) => !isOpen)}
              className="flex max-w-[46vw] items-center gap-2 rounded-xl border border-transparent px-2 py-1.5 transition hover:border-neutral-200 hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] focus-visible:ring-offset-2 sm:max-w-none sm:gap-2.5 sm:px-3"
              aria-label={`Menu akun ${user.name}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <Avatar user={user} size="h-9 w-9" />
              <span className="hidden max-w-40 truncate text-sm font-bold text-neutral-800 sm:inline">{user.name}</span>
              <ChevronDown size={16} className={`shrink-0 text-neutral-500 transition-transform ${menuOpen ? "rotate-180" : ""}`} />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-full z-40 mt-2 w-56 overflow-hidden rounded-2xl border border-neutral-200 bg-white p-2 shadow-xl shadow-neutral-900/10" role="menu" aria-label="Menu akun">
                <div className="mb-1 border-b border-neutral-100 px-3 py-2.5">
                  <p className="truncate text-sm font-bold text-neutral-900">{user.name}</p>
                  <p className="truncate text-xs text-neutral-500">{user.email}</p>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  aria-current={page === "profile" ? "page" : undefined}
                  onClick={() => navigateTo("profile")}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
                    page === "profile" ? "bg-[#f4f4f5] text-[#262626]" : "text-neutral-700 hover:bg-neutral-100"
                  }`}
                >
                  <UserRound size={18} /> Profil
                </button>
                <button
                  type="button"
                  role="menuitem"
                  aria-current={page === "editProfile" ? "page" : undefined}
                  onClick={() => navigateTo("editProfile")}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
                    page === "editProfile" ? "bg-[#f4f4f5] text-[#262626]" : "text-neutral-700 hover:bg-neutral-100"
                  }`}
                >
                  <Pencil size={18} /> Edit profil
                </button>
                <button
                  type="button"
                  role="menuitem"
                  aria-current={page === "security" ? "page" : undefined}
                  onClick={() => navigateTo("security")}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
                    page === "security" ? "bg-[#f4f4f5] text-[#262626]" : "text-neutral-700 hover:bg-neutral-100"
                  }`}
                >
                  <ShieldCheck size={18} /> Keamanan akun
                </button>
                <div className="my-1 border-t border-neutral-100" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { setMenuOpen(false); onLogout(); }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50"
                >
                  <LogOut size={18} /> Keluar
                </button>
              </div>
            )}
          </div>

          {/* <button
            type="button"
            onClick={() => navigateTo("saved")}
            aria-label="Postingan tersimpan"
            aria-current={page === "saved" ? "page" : undefined}
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] focus-visible:ring-offset-2 ${
              page === "saved" ? "bg-[#f4f4f5] text-[#262626]" : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
            }`}
          >
            <Bookmark size={18} />
          </button> */}
        </nav>
      </div>
    </header>
  );
}
// pada page ini menampilkan identitas aplikasi dan navigasi utama pada topbar. Topbar mencakup tombol untuk beranda, notifikasi, dan menu akun pengguna. Notifikasi diperbarui secara berkala, dan menu akun memungkinkan pengguna untuk mengakses profil, mengedit profil, mengelola keamanan akun, dan keluar dari aplikasi.