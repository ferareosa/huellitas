import { useEffect } from "react";
import { useLoaderData, useNavigate, type MetaFunction } from "react-router";
import { useSupabaseSession } from "~/hooks/use-supabase-session";
import { LandingView } from "~/features/home/views/landing-view";
import type { HomeLoaderData } from "~/services/pets/home-loader.server";
import { homeLoader } from "~/services/pets/home-loader.server";

export const loader = homeLoader;

export const meta: MetaFunction = () => [
  { title: "Huellitas · Búsqueda y adopción" },
  {
    name: "description",
    content:
      "Landing page para levantar reportes de mascotas perdidas, conectar adopciones y mostrar avistamientos con contexto geográfico.",
  },
];

export default function Home() {
  const { carouselPets, mosaicPets } = useLoaderData<HomeLoaderData>();
  const navigate = useNavigate();
  const { session, ready } = useSupabaseSession();

  useEffect(() => {
    if (ready && !session) {
      navigate("/acceso", { replace: true });
    }
  }, [ready, session, navigate]);

  if (!ready) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <p className="text-sm text-white/70">Verificando sesión...</p>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <p className="text-sm text-white/70">Redirigiendo a acceso seguro...</p>
      </main>
    );
  }
  return (
    <LandingView
      carouselPets={carouselPets}
      mosaicPets={mosaicPets}
      onLogoutRequest={() => navigate("/acceso")}
    />
  );
}
