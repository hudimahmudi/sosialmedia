import { useEffect, useRef, useState } from "react";
import { ChevronDown, House, LogOut, Pencil, ShieldCheck, UserRound } from "lucide-react";
import Avatar from "./Avatar.jsx";

// Menampilkan identitas aplikasi dan navigasi utama pada topbar.
export default function TopBar({ user, page, onNavigate, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Menutup menu ketika pengguna menekan area di luar menu atau tombol Escape.
  useEffect(() => {
    function handlePointerDown(event) {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") setMenuOpen(false);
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
    onNavigate(nextPage);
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
            className={`inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] focus-visible:ring-offset-2 sm:px-4 ${
              page === "feed"
                ? "bg-[#f4f4f5] text-[#262626] shadow-sm shadow-[#171717]/10"
                : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
            }`}
          >
            <House size={18} />
            {/* <span>Beranda</span> */}
          </button>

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
        </nav>
      </div>
    </header>
  );
}
