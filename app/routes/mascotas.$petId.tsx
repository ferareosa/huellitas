import { Link, useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";
import type { PetDetailLoaderData } from "~/services/pets/pet-detail-loader.server";
import { petDetailLoader } from "~/services/pets/pet-detail-loader.server";

export const loader = async ({ params }: LoaderFunctionArgs) => {
  const petId = params.petId;
  if (!petId) {
    throw new Response("Pet ID missing", { status: 400 });
  }

  const data = await petDetailLoader(petId);
  if (!data) {
    throw new Response("Mascota no encontrada", { status: 404 });
  }

  return data;
};

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const petName = data?.pet.name ?? "Mascota no encontrada";
  return [
    { title: `Huellitas · ${petName}` },
    {
      name: "description",
      content: `Ficha detallada de ${petName} en la red Huellitas.`,
    },
  ];
};

export default function PetDetailRoute() {
  const { pet } = useLoaderData<typeof loader>();
  const isLost = pet.status === "lost";
  const mapSrc = pet.lastSeen.coordinates
    ? buildOsmEmbedUrl(pet.lastSeen.coordinates.lat, pet.lastSeen.coordinates.lng)
    : null;

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-10 text-white sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-emerald-300">Ficha Huellitas</p>
            <h1 className="text-3xl font-semibold sm:text-4xl">{pet.name}</h1>
            <p className="text-sm text-white/70">
              {pet.status === "lost" ? "Seguimos buscándolo" : "Disponible para adopción"}
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:border-white/60"
          >
            ← Volver al panel
          </Link>
        </header>

        <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="overflow-hidden rounded-3xl border border-white/10">
            <img
              src={pet.photoUrl}
              alt={pet.name}
              className="h-[360px] w-full object-cover sm:h-[420px] lg:h-[520px]"
              loading="lazy"
            />
          </div>
          <div className="space-y-5 rounded-3xl border border-white/10 bg-white/5 p-5">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-white/60">
                {pet.species} · {pet.breed}
              </p>
              <p className="mt-1 text-sm text-white/70">{pet.age}</p>
              <p className="mt-3 text-sm text-white/80">{pet.description}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-white/60">Etiquetas</p>
              <ul className="mt-2 flex flex-wrap gap-2 text-xs text-white/80">
                {pet.tags.map((tag) => (
                  <li key={tag} className="rounded-full bg-white/10 px-3 py-1">
                    {tag}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl bg-slate-950/30 p-4 text-sm text-white/80">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
                Último avistamiento
              </p>
              <p className="text-base font-semibold">
                {pet.lastSeen.city}, {pet.lastSeen.state}
              </p>
              <p className="text-xs text-white/60">{pet.lastSeen.reference}</p>
            </div>
            <div className="flex flex-col gap-2 rounded-2xl border border-white/15 p-4 text-sm text-white/80">
              <p className="text-xs uppercase tracking-[0.3em] text-white/60">Contacto</p>
              <p className="text-base font-semibold">{pet.contact.name}</p>
              <a
                href={`tel:${pet.contact.phone}`}
                className="text-emerald-300 transition hover:text-emerald-200"
              >
                {pet.contact.phone}
              </a>
            </div>
          </div>
        </section>

        {isLost && (
          <section className="rounded-3xl border border-emerald-400/20 bg-emerald-950/20 p-5 text-white/90">
            <p className="text-xs uppercase tracking-[0.35em] text-emerald-200">Última ubicación conocida</p>
            <h2 className="mt-2 text-2xl font-semibold">
              {pet.lastSeen.city}, {pet.lastSeen.state}
            </h2>
            <p className="text-sm text-white/80">{pet.lastSeen.reference}</p>
            {mapSrc ? (
              <iframe
                title={`Ubicación de ${pet.name}`}
                src={mapSrc}
                loading="lazy"
                className="mt-4 h-64 w-full rounded-2xl border border-white/15"
              />
            ) : (
              <p className="mt-4 text-xs text-white/60">
                Agrega coordenadas desde el reporte para activar el mapa colaborativo.
              </p>
            )}
          </section>
        )}
      </div>
    </main>
  );
}

function buildOsmEmbedUrl(lat: number, lng: number) {
  const delta = 0.01;
  const bbox = [lng - delta, lat - delta, lng + delta, lat + delta]
    .map((value) => value.toFixed(6))
    .join("%2C");
  const marker = `${lat.toFixed(6)}%2C${lng.toFixed(6)}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${marker}`;
}
