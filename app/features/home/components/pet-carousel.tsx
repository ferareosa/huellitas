import type { CSSProperties } from "react";
import { Link } from "react-router";
import type { FeaturedPet } from "../types";

type PetCarouselProps = {
  pets: FeaturedPet[];
  activeIndex: number;
  trackStyle: CSSProperties;
  onNext: () => void;
  onPrev: () => void;
};

export function PetCarousel({ pets, activeIndex, trackStyle, onNext, onPrev }: PetCarouselProps) {
  return (
    <div className="mx-auto w-full max-w-[90vw] space-y-4 rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur sm:p-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-white/60">Mascotas destacadas</p>
        </div>
        <div className="flex gap-2">
          <button
            className="rounded-full border border-white/20 p-2 text-white/70 transition hover:border-white/40 hover:text-white"
            onClick={onPrev}
            aria-label="Mascota anterior"
          >
            ‹
          </button>
          <button
            className="rounded-full border border-white/20 p-2 text-white/70 transition hover:border-white/40 hover:text-white"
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
            <Link
              key={pet.id}
              to={`/mascotas/${pet.id}`}
              className="min-w-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              <article className="rounded-2xl">
                <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr] lg:pr-4">
                  <div className="relative mx-auto flex w-full max-w-[520px] justify-center overflow-hidden rounded-2xl">
                    <img
                      src={pet.photoUrl}
                      alt={pet.name}
                      className="h-[260px] w-full max-w-[360px] rounded-2xl object-cover sm:h-[320px] sm:max-w-[420px] lg:h-[420px] lg:max-w-[520px]"
                      loading="lazy"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-slate-950/70 px-4 py-1 text-[11px] font-semibold uppercase tracking-[0.4em] sm:left-4 sm:top-4">
                      {pet.status === "lost" ? "Buscamos a" : "Listo para adopción"}
                    </span>
                  </div>
                  <div className="flex flex-col gap-4 rounded-2xl bg-slate-950/10">
                    <div className="space-y-2">
                      <p className="text-xs uppercase tracking-[0.3em] text-white/60">
                        {pet.species} · {pet.breed}
                      </p>
                      <h3 className="text-2xl font-semibold sm:text-3xl">{pet.name}</h3>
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
                    <div className="flex flex-col gap-1 text-sm text-white/70 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-xs uppercase tracking-[0.3em] text-white/50">Contacto</p>
                        <p>{pet.contact.name}</p>
                      </div>
                      <button
                        type="button"
                        className="font-semibold text-emerald-300 transition hover:text-emerald-200"
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          if (typeof window !== "undefined") {
                            window.location.href = `tel:${pet.contact.phone}`;
                          }
                        }}
                      >
                        {pet.contact.phone}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            </Link>
          ))}
        </div>
      </div>
      <p className="text-center text-xs uppercase tracking-[0.5em] text-white/50">
        {String(activeIndex + 1).padStart(2, "0")} / {String(pets.length).padStart(2, "0")}
      </p>
    </div>
  );
}
