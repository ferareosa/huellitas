import { useEffect } from "react";
import { useNavigate } from "react-router";
import { AuthPanel } from "~/features/home/components/auth-panel";
import { useSupabaseSession } from "~/hooks/use-supabase-session";

type AuthPageProps = {
  supabaseAvailable?: boolean;
};

export function AuthPage({ supabaseAvailable = true }: AuthPageProps = {}) {
  const navigate = useNavigate();
  const { session, ready } = useSupabaseSession();

  useEffect(() => {
    if (ready && session) {
      navigate("/", { replace: true });
    }
  }, [ready, session, navigate]);

  if (session) {
    return null;
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-12 sm:px-6 lg:py-16">
        <section className="rounded-[32px] border border-white/10 bg-slate-900/60 p-6 sm:p-10">
          <header className="space-y-4 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.6em] text-emerald-300">
              Acceso Huellitas
            </p>
            <h1 className="text-3xl font-semibold sm:text-4xl">Inicia sesión o registra tu equipo</h1>
            <p className="text-sm text-white/70 sm:text-base">
              Centralizamos la comunicación entre rescatistas, familias y voluntariado. Usa tu cuenta
              para dar seguimiento a reportes, registrar adopciones y publicar alertas.
            </p>
            {!supabaseAvailable && (
              <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-100">
                Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY para habilitar el inicio de sesión.
              </p>
            )}
          </header>
          <div className="mt-10">
            <AuthPanel id="auth-panel" />
          </div>
        </section>
      </div>
    </main>
  );
}
