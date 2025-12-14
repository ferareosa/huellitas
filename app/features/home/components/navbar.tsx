import { Link } from "react-router";
import { getSupabaseClient } from "~/lib/supabase-client";

type NavbarProps = {
  onLogoutRequest?: () => void;
};

export function Navbar({ onLogoutRequest }: NavbarProps = {}) {
  const handleLogout = async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch (error) {
        console.error("Supabase sign-out failed", error);
      }
    }

    if (onLogoutRequest) {
      onLogoutRequest();
      return;
    }

    if (typeof window !== "undefined") {
      window.location.href = "/acceso";
    }
  };

  return (
    <nav className="rounded-3xl border border-white/15 bg-slate-950/60 p-4 shadow-xl shadow-black/20 backdrop-blur-md sm:p-5">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex flex-1 flex-col">
          <span className="text-xs font-semibold uppercase tracking-[0.6em] text-emerald-300">
            Huellitas
          </span>
          <p className="text-xl font-semibold text-white">Red colaborativa de búsqueda</p>
        </div>
        <div className="hidden items-center gap-2 lg:flex">
          <Link
            to="/mis-publicaciones"
            className="rounded-full border border-white/30 px-5 py-2 text-sm font-semibold text-white transition hover:border-white/60"
          >
            Mis publicaciones
          </Link>
          <button
            onClick={handleLogout}
            className="rounded-full border border-white/30 px-5 py-2 text-sm font-semibold text-white transition hover:border-white/60"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
      <Link
        to="/mis-publicaciones"
        className="mt-4 flex w-full items-center justify-center rounded-full border border-white/30 px-5 py-3 text-sm font-semibold text-white transition hover:border-white/60 lg:hidden"
      >
        Mis publicaciones
      </Link>
      <button
        onClick={handleLogout}
        className="mt-3 w-full rounded-full border border-white/30 px-5 py-3 text-sm font-semibold text-white transition hover:border-white/60 lg:hidden"
      >
        Cerrar sesión
      </button>
    </nav>
  );
}
