import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabaseClient } from "~/lib/supabase-client";

type AuthPanelProps = {
  id?: string;
};

type AuthMode = "login" | "register";
type OAuthProvider = "google" | "facebook";

export function AuthPanel({ id = "auth-panel" }: AuthPanelProps = {}) {
  const [session, setSession] = useState<Session | null>(null);
  const [mode, setMode] = useState<AuthMode>("login");
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [registerForm, setRegisterForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
  });
  const [message, setMessage] = useState<
    { variant: "success" | "error"; text: string } | null
  >(null);
  const [loadingMode, setLoadingMode] = useState<AuthMode | null>(null);
  const [oauthLoading, setOauthLoading] = useState<OAuthProvider | null>(null);
  const [supabaseReady, setSupabaseReady] = useState(true);
  const oauthButtons = [
    {
      provider: "google" as const,
      label: "Continuar con Google",
      buttonClass:
        "border-white/40 bg-white text-slate-900 shadow-[0_10px_40px_rgba(15,23,42,0.15)] hover:bg-white/90",
      iconClass: "bg-white text-slate-900",
      iconLabel: "G",
      caretClass: "text-slate-900/80",
    },
    {
      provider: "facebook" as const,
      label: "Continuar con Facebook",
      buttonClass:
        "border-[#2844d4] bg-[#1877F2] text-white shadow-[0_10px_40px_rgba(24,119,242,0.35)] hover:bg-[#1461c7]",
      iconClass: "bg-white/10 text-white",
      iconLabel: "f",
      caretClass: "text-white/80",
    },
  ];

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setSupabaseReady(false);
      setMessage({
        variant: "error",
        text: "Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY para habilitar el acceso.",
      });
      return;
    }

    setSupabaseReady(true);

    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) {
      setSupabaseReady(false);
      setMessage({
        variant: "error",
        text: "Supabase no está configurado en este entorno.",
      });
      return;
    }

    setLoadingMode("login");
    setMessage(null);
    const { error } = await supabase.auth.signInWithPassword({
      email: loginForm.email,
      password: loginForm.password,
    });

    if (error) {
      setMessage({ variant: "error", text: error.message });
    } else {
      setMessage({ variant: "success", text: "Inicio de sesión exitoso." });
    }
    setLoadingMode(null);
  };

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) {
      setSupabaseReady(false);
      setMessage({
        variant: "error",
        text: "Supabase no está configurado en este entorno.",
      });
      return;
    }

    setLoadingMode("register");
    setMessage(null);
    const { error } = await supabase.auth.signUp({
      email: registerForm.email,
      password: registerForm.password,
      options: {
        data: { fullName: registerForm.name, phone: registerForm.phone },
      },
    });

    if (error) {
      setMessage({ variant: "error", text: error.message });
    } else {
      setMessage({
        variant: "success",
        text: "Cuenta creada. Revisa tu correo para confirmar y luego inicia sesión.",
      });
      setMode("login");
      setLoginForm((prev) => ({ ...prev, email: registerForm.email }));
    }
    setLoadingMode(null);
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return;
    }
    await supabase.auth.signOut();
    setMessage({ variant: "success", text: "Sesión cerrada correctamente." });
  };

  const handleOAuth = async (provider: OAuthProvider) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setSupabaseReady(false);
      setMessage({
        variant: "error",
        text: "Supabase no está configurado en este entorno.",
      });
      return;
    }

    setOauthLoading(provider);
    setMessage(null);
    const redirectTo =
      typeof window !== "undefined" ? `${window.location.origin}/acceso` : undefined;
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo },
    });

    if (error) {
      setMessage({ variant: "error", text: error.message });
      setOauthLoading(null);
      return;
    }

    if (data?.url && typeof window !== "undefined") {
      window.location.href = data.url;
    } else {
      setMessage({ variant: "success", text: "Continúa el flujo en la ventana emergente." });
      setOauthLoading(null);
    }
  };

  const toggleMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setMessage(null);
  };

  const renderTabs = () => (
    <div className="mt-6 flex gap-2 rounded-full bg-white/10 p-1">
      {([
        { label: "Iniciar sesión", value: "login" },
        { label: "Crear cuenta", value: "register" },
      ] as const).map((tab) => (
        <button
          key={tab.value}
          onClick={() => toggleMode(tab.value)}
          className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
            mode === tab.value
              ? "bg-white text-slate-950"
              : "text-white/70 hover:text-white"
          }`}
          type="button"
        >
          {tab.label}
        </button>
      ))}
    </div>
  );

  return (
    <section
      id={id}
      className="rounded-3xl border border-white/10 bg-gradient-to-b from-slate-900 to-slate-900/40 p-6"
    >
      {session ? (
        <div className="mt-6 space-y-4 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-sm">
          <p className="text-white/80">Sesión activa con {session.user.email}</p>
          <button
            onClick={handleSignOut}
            className="w-full rounded-full bg-white/10 py-2 font-semibold text-white hover:bg-white/20"
          >
            Cerrar sesión
          </button>
        </div>
      ) : (
        <>
          <div className="mt-6 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
              Acceso rápido con redes
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {oauthButtons.map((button) => (
                <button
                  key={button.provider}
                  type="button"
                  onClick={() => handleOAuth(button.provider)}
                  disabled={!supabaseReady || oauthLoading === button.provider}
                  className={`group flex items-center justify-between gap-3 rounded-3xl border px-4 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${button.buttonClass}`}
                >
                  <span
                    className={`flex h-10 w-10 flex-none items-center justify-center rounded-2xl text-base font-bold ${button.iconClass}`}
                  >
                    {oauthLoading === button.provider ? "…" : button.iconLabel}
                  </span>
                  <span className="flex-1 text-left text-sm font-semibold">
                    {oauthLoading === button.provider ? "Redireccionando..." : button.label}
                  </span>
                  <span
                    aria-hidden
                    className={`text-xs font-semibold transition duration-200 group-hover:translate-x-0.5 ${button.caretClass}`}
                  >
                    →
                  </span>
                </button>
              ))}
            </div>
          </div>

          {renderTabs()}

          {mode === "login" ? (
            <form className="mt-6 space-y-4" onSubmit={handleLogin}>
              <label className="text-sm text-white/70" htmlFor="login-email">
                Correo electrónico
              </label>
              <input
                id="login-email"
                type="email"
                required
                placeholder="tucorreo@huellitas.mx"
                value={loginForm.email}
                onChange={(event) =>
                  setLoginForm((prev) => ({ ...prev, email: event.target.value }))
                }
                disabled={!supabaseReady}
                className="w-full rounded-2xl border border-white/20 bg-transparent px-4 py-3 text-sm outline-none focus:border-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
              />
              <label className="text-sm text-white/70" htmlFor="login-password">
                Contraseña
              </label>
              <input
                id="login-password"
                type="password"
                required
                placeholder="••••••••"
                value={loginForm.password}
                onChange={(event) =>
                  setLoginForm((prev) => ({ ...prev, password: event.target.value }))
                }
                disabled={!supabaseReady}
                className="w-full rounded-2xl border border-white/20 bg-transparent px-4 py-3 text-sm outline-none focus:border-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!supabaseReady || loadingMode === "login"}
                className="w-full rounded-full bg-emerald-400 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:bg-white/30"
              >
                {loadingMode === "login" ? "Ingresando..." : "Entrar"}
              </button>
            </form>
          ) : (
            <form className="mt-6 space-y-4" onSubmit={handleRegister}>
              <label className="text-sm text-white/70" htmlFor="register-name">
                Nombre completo
              </label>
              <input
                id="register-name"
                type="text"
                required
                placeholder="Ej. Ana López"
                value={registerForm.name}
                onChange={(event) =>
                  setRegisterForm((prev) => ({ ...prev, name: event.target.value }))
                }
                disabled={!supabaseReady}
                className="w-full rounded-2xl border border-white/20 bg-transparent px-4 py-3 text-sm outline-none focus:border-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
              />
              <label className="text-sm text-white/70" htmlFor="register-email">
                Correo electrónico
              </label>
              <input
                id="register-email"
                type="email"
                required
                placeholder="rescate@huellitas.mx"
                value={registerForm.email}
                onChange={(event) =>
                  setRegisterForm((prev) => ({ ...prev, email: event.target.value }))
                }
                disabled={!supabaseReady}
                className="w-full rounded-2xl border border-white/20 bg-transparent px-4 py-3 text-sm outline-none focus:border-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
              />
              <label className="text-sm text-white/70" htmlFor="register-phone">
                Teléfono de contacto (opcional)
              </label>
              <input
                id="register-phone"
                type="tel"
                placeholder="+52 55 0000 0000"
                value={registerForm.phone}
                onChange={(event) =>
                  setRegisterForm((prev) => ({ ...prev, phone: event.target.value }))
                }
                disabled={!supabaseReady}
                className="w-full rounded-2xl border border-white/20 bg-transparent px-4 py-3 text-sm outline-none focus:border-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
              />
              <label className="text-sm text-white/70" htmlFor="register-password">
                Crea una contraseña
              </label>
              <input
                id="register-password"
                type="password"
                required
                placeholder="Mínimo 6 caracteres"
                value={registerForm.password}
                onChange={(event) =>
                  setRegisterForm((prev) => ({ ...prev, password: event.target.value }))
                }
                disabled={!supabaseReady}
                className="w-full rounded-2xl border border-white/20 bg-transparent px-4 py-3 text-sm outline-none focus:border-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!supabaseReady || loadingMode === "register"}
                className="w-full rounded-full bg-emerald-400 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:bg-white/30"
              >
                {loadingMode === "register" ? "Creando cuenta..." : "Registrarme"}
              </button>
            </form>
          )}
        </>
      )}

      {message && (
        <p
          className={`mt-4 text-xs ${
            message.variant === "error" ? "text-rose-200" : "text-emerald-200"
          }`}
        >
          {message.text}
        </p>
      )}
    </section>
  );
}
