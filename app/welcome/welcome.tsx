import {
  type CSSProperties,
  type FormEvent,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabaseClient } from "../lib/supabase-client";

export type FeaturedPet = {
  id: string;
  name: string;
  status: "lost" | "adoption";
  species: string;
  breed: string;
  age: string;
  description: string;
  tags: string[];
  photoUrl: string;
  contact: { name: string; phone: string };
  lastSeen: {
    city: string;
    state: string;
    country: string;
    reference: string;
    coordinates?: { lat: number; lng: number };
  };
};

type WelcomeProps = {
  pets: FeaturedPet[];
};

export function Welcome({ pets }: WelcomeProps) {
  const { activePet, activeIndex, trackStyle, next, prev } = usePetCarousel(pets);
  const heroMetrics = useMemo(
    () => [
      { label: "Reportes activos", value: Math.max(pets.length, 4).toString() },
      { label: "Adopciones en curso", value: "18" },
      { label: "Ciudades conectadas", value: "32" },
    ],
    [pets.length],
  );

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-6 py-14 lg:gap-16">
        <HeroSection metrics={heroMetrics} />

        <section className="grid gap-8 lg:grid-cols-[2fr_1fr]">
          <PetCarousel
            pets={pets}
            activeIndex={activeIndex}
            trackStyle={trackStyle}
            onNext={next}
            onPrev={prev}
          />
          <AuthPanel />
        </section>

        <section className="grid gap-8 lg:grid-cols-[2fr_1fr]">
          <GeoPanel pet={activePet} />
          <RequestsPanel />
        </section>
      </div>
    </main>
  );
}

function HeroSection({
  metrics,
}: {
  metrics: { label: string; value: string }[];
}) {
  return (
    <section className="flex flex-col gap-8 lg:flex-row lg:items-center">
      <div className="space-y-6">
        <AlgoliaBadge />
        <div className="space-y-4">
          <p className="text-sm font-semibold uppercase tracking-[0.4em] text-white/60">
            Huellitas · Red colaborativa
          </p>
          <h1 className="text-4xl font-semibold sm:text-5xl">
            Levanta pedidos de búsqueda y adopción en minutos
          </h1>
          <p className="text-base text-white/70 sm:text-lg">
            Centraliza reportes de mascotas perdidas, geolocaliza los últimos
            avistamientos y coordina adopciones con la comunidad usando datos en
            tiempo real de Algolia y autenticación segura con Supabase.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="rounded-full bg-emerald-400 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300">
            Levantar reporte
          </button>
          <button className="rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white transition hover:border-white/60">
            Ver adopciones disponibles
          </button>
        </div>
      </div>
      <div className="flex flex-1 flex-wrap gap-4 rounded-3xl border border-white/10 bg-white/5 p-6">
        {metrics.map((metric) => (
          <article key={metric.label} className="flex min-w-[140px] flex-col">
            <span className="text-3xl font-semibold">{metric.value}</span>
            <span className="text-sm text-white/60">{metric.label}</span>
          </article>
        ))}
      </div>
    </section>
  );
}

function AlgoliaBadge() {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-1 text-[11px] uppercase tracking-[0.3em] text-white/60">
      <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden />
      Datos sincronizados con Algolia
    </span>
  );
}

type PetCarouselProps = {
  pets: FeaturedPet[];
  activeIndex: number;
  trackStyle: CSSProperties;
  onNext: () => void;
  onPrev: () => void;
};

function PetCarousel({ pets, activeIndex, trackStyle, onNext, onPrev }: PetCarouselProps) {
  return (
    <div className="space-y-4 rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm text-white/60">Mascotas destacadas</p>
          <p className="text-lg font-semibold">Carrousel Algolia</p>
        </div>
        <div className="flex gap-2">
          <button
            className="rounded-full border border-white/20 p-2 text-white/70 hover:text-white"
            onClick={onPrev}
            aria-label="Mascota anterior"
          >
            ‹
          </button>
          <button
            className="rounded-full border border-white/20 p-2 text-white/70 hover:text-white"
            onClick={onNext}
            aria-label="Siguiente mascota"
          >
            ›
          </button>
        </div>
      </header>

      <div className="relative overflow-hidden rounded-2xl">
        <div className="flex transition-transform duration-500" style={trackStyle}>
          {pets.map((pet) => (
            <article key={pet.id} className="min-w-full rounded-2xl">
              <div className="grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
                <div className="relative overflow-hidden rounded-2xl">
                  <img
                    src={pet.photoUrl}
                    alt={pet.name}
                    className="h-80 w-full rounded-2xl object-cover"
                    loading="lazy"
                  />
                  <span className="absolute left-4 top-4 rounded-full bg-slate-950/70 px-4 py-1 text-xs font-semibold uppercase tracking-widest">
                    {pet.status === "lost" ? "Buscamos a" : "Listo para adopción"}
                  </span>
                </div>
                <div className="flex flex-col gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-white/60">
                      {pet.species} · {pet.breed}
                    </p>
                    <h3 className="text-3xl font-semibold">{pet.name}</h3>
                    <p className="text-sm text-white/70">{pet.description}</p>
                  </div>
                  <ul className="flex flex-wrap gap-2 text-xs text-white/80">
                    {pet.tags.map((tag) => (
                      <li key={tag} className="rounded-full bg-white/10 px-3 py-1">
                        {tag}
                      </li>
                    ))}
                  </ul>
                  <div className="rounded-2xl bg-white/5 p-4 text-sm text-white/80">
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
                      Último avistamiento
                    </p>
                    <p className="text-base font-semibold">
                      {pet.lastSeen.city}, {pet.lastSeen.state}
                    </p>
                    <p className="text-xs text-white/60">{pet.lastSeen.reference}</p>
                  </div>
                  <div className="flex items-center justify-between text-sm text-white/70">
                    <div>
                      <p className="text-xs uppercase tracking-[0.3em] text-white/50">Contacto</p>
                      <p>{pet.contact.name}</p>
                    </div>
                    <a
                      className="font-semibold text-emerald-300 hover:text-emerald-200"
                      href={`tel:${pet.contact.phone}`}
                    >
                      {pet.contact.phone}
                    </a>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
      <p className="text-center text-xs uppercase tracking-[0.5em] text-white/50">
        {String(activeIndex + 1).padStart(2, "0")} / {String(pets.length).padStart(2, "0")}
      </p>
    </div>
  );
}

function AuthPanel() {
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setMessage("Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY para habilitar el acceso.");
      return;
    }

    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  const handleMagicLink = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) {
      setMessage("Supabase no está configurado en este entorno.");
      return;
    }

    setLoading(true);
    setMessage(null);
    const emailRedirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/dashboard`
        : undefined;

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo },
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Enviamos un enlace mágico a tu correo.");
    }
    setLoading(false);
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return;
    }
    await supabase.auth.signOut();
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-slate-900 to-slate-900/40 p-6">
      <p className="text-sm font-semibold uppercase tracking-[0.3em] text-white/60">
        Acceso seguro
      </p>
      <h2 className="mt-2 text-2xl font-semibold">Supabase Auth</h2>
      <p className="text-sm text-white/70">
        Autentica rescatistas y familias para seguir cada reporte.
      </p>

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
        <form className="mt-6 space-y-4" onSubmit={handleMagicLink}>
          <label className="text-sm text-white/70" htmlFor="auth-email">
            Recibe un enlace mágico
          </label>
          <input
            id="auth-email"
            type="email"
            required
            placeholder="tucorreo@huellitas.mx"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-2xl border border-white/20 bg-transparent px-4 py-3 text-sm outline-none focus:border-emerald-300"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-emerald-400 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:bg-white/30"
          >
            {loading ? "Enviando..." : "Recibir acceso"}
          </button>
          {message && <p className="text-xs text-white/70">{message}</p>}
        </form>
      )}
    </div>
  );
}

function GeoPanel({ pet }: { pet?: FeaturedPet }) {
  if (!pet) {
    return (
      <section className="rounded-3xl border border-white/10 bg-white/5 p-6">
        <p className="text-white/70">Aún no hay reportes para mostrar.</p>
      </section>
    );
  }

  const hasCoordinates = Boolean(pet.lastSeen.coordinates);
  const mapSrc = hasCoordinates
    ? buildOsmEmbedUrl(
        pet.lastSeen.coordinates!.lat,
        pet.lastSeen.coordinates!.lng,
      )
    : null;

  return (
    <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 to-slate-800 p-6">
      <header className="flex items-center gap-2">
        <MapPinIcon />
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-white/50">
            Último punto reportado
          </p>
          <p className="text-2xl font-semibold">{pet.lastSeen.city}</p>
        </div>
      </header>
      <p className="mt-2 text-sm text-white/70">{pet.lastSeen.reference}</p>
      <p className="text-xs uppercase tracking-[0.3em] text-emerald-300">
        {pet.status === "lost" ? "En búsqueda" : "Rescate confirmado"}
      </p>

      {mapSrc ? (
        <iframe
          title={`Ubicación de ${pet.name}`}
          src={mapSrc}
          loading="lazy"
          className="mt-6 h-64 w-full rounded-2xl border border-white/10"
        />
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-white/20 p-6 text-sm text-white/60">
          Agrega coordenadas desde el formulario para activar el mapa colaborativo.
        </div>
      )}
    </section>
  );
}

function RequestsPanel() {
  const items = [
    {
      title: "Búsqueda inmediata",
      description:
        "Comparte el reporte con la red y activa notificaciones segmentadas por colonia.",
    },
    {
      title: "Adopciones responsables",
      description:
        "Filtra perfiles por capacidad del hogar y seguimiento posadopción.",
    },
    {
      title: "Bitácora geográfica",
      description:
        "Vincula fotos, audio y ubicación exacta para cada avistamiento.",
    },
  ];

  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-slate-100 bg-white p-6 text-slate-900">
      <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">
        Flujo Huellitas
      </p>
      <h3 className="text-2xl font-semibold">Levanta una solicitud</h3>
      <p className="text-sm text-slate-600">
        Cada caso se sincroniza con Algolia para búsquedas instantáneas y con Supabase
        para mantener el historial seguro.
      </p>
      <ul className="space-y-4">
        {items.map((item) => (
          <li key={item.title} className="rounded-2xl border border-slate-200 p-4">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
              {item.title}
            </p>
            <p className="text-sm text-slate-600">{item.description}</p>
          </li>
        ))}
      </ul>
      <button className="mt-2 rounded-full bg-slate-900 py-3 text-sm font-semibold text-white">
        Crear solicitud
      </button>
    </section>
  );
}

function usePetCarousel(pets: FeaturedPet[]) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (pets.length <= 1) {
      return;
    }
    const id = window.setInterval(() => {
      setIndex((value) => (value + 1) % pets.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, [pets.length]);

  const safeIndex = pets.length ? Math.min(index, pets.length - 1) : 0;
  const activePet = pets[safeIndex];

  return {
    activePet,
    activeIndex: safeIndex,
    trackStyle: { transform: `translateX(-${safeIndex * 100}%)` } satisfies CSSProperties,
    next: () =>
      setIndex((value) => (pets.length ? (value + 1) % pets.length : 0)),
    prev: () =>
      setIndex((value) => (pets.length ? (value - 1 + pets.length) % pets.length : 0)),
  };
}

function buildOsmEmbedUrl(lat: number, lng: number) {
  const delta = 0.01;
  const bbox = [lng - delta, lat - delta, lng + delta, lat + delta]
    .map((value) => value.toFixed(6))
    .join("%2C");
  const marker = `${lat.toFixed(6)}%2C${lng.toFixed(6)}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${marker}`;
}

function MapPinIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="text-emerald-300"
    >
      <path
        d="M12 22c3-4 6-7.333 6-11a6 6 0 1 0-12 0c0 3.667 3 7 6 11Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="11" r="2" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
