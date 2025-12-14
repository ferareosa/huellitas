import type { FeaturedPet } from "../types";

type GeoPanelProps = {
  pet?: FeaturedPet;
};

export function GeoPanel({ pet }: GeoPanelProps) {
  if (!pet) {
    return (
      <section className="rounded-3xl border border-white/10 bg-white/5 p-6">
        <p className="text-white/70">Aún no hay reportes para mostrar.</p>
      </section>
    );
  }

  const hasCoordinates = Boolean(pet.lastSeen.coordinates);
  const mapSrc = hasCoordinates
    ? buildOsmEmbedUrl(pet.lastSeen.coordinates!.lat, pet.lastSeen.coordinates!.lng)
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
