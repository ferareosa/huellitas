import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { AlgoliaSearchBar } from "./algolia-search-bar";
import type { FeaturedPet } from "../types";

const statusLabels: Record<FeaturedPet["status"], string> = {
  lost: "Perdidos",
  adoption: "Adopción",
};

const statusBadge: Record<FeaturedPet["status"], string> = {
  lost: "text-amber-300",
  adoption: "text-emerald-300",
};

const statusOptions: FeaturedPet["status"][] = ["lost", "adoption"];

type PetDiscoverySectionProps = {
  pets: FeaturedPet[];
};

export function PetDiscoverySection({ pets }: PetDiscoverySectionProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<Set<FeaturedPet["status"]>>(new Set());
  const [speciesFilter, setSpeciesFilter] = useState<Set<string>>(new Set());
  const [stateFilter, setStateFilter] = useState<Set<string>>(new Set());

  const uniqueSpecies = useMemo(() => Array.from(new Set(pets.map((pet) => pet.species))).sort(), [
    pets,
  ]);
  const uniqueStates = useMemo(() => Array.from(new Set(pets.map((pet) => pet.lastSeen.state))).sort(), [
    pets,
  ]);

  const filteredPets = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return pets.filter((pet) => {
      const matchesStatus = !statusFilter.size || statusFilter.has(pet.status);
      const matchesSpecies = !speciesFilter.size || speciesFilter.has(pet.species);
      const matchesState = !stateFilter.size || stateFilter.has(pet.lastSeen.state);

      const matchesQuery = !normalizedQuery
        ? true
        : [
            pet.name,
            pet.description,
            pet.breed,
            pet.lastSeen.city,
            pet.lastSeen.state,
            pet.tags.join(" "),
          ]
            .filter(Boolean)
            .some((field) => field.toLowerCase().includes(normalizedQuery));

      return matchesStatus && matchesSpecies && matchesState && matchesQuery;
    });
  }, [pets, query, speciesFilter, stateFilter, statusFilter]);

  const activeFilters = statusFilter.size + speciesFilter.size + stateFilter.size;

  const handleToggleStatus = (value: FeaturedPet["status"]) => {
    setStatusFilter((prev) => toggleValue(prev, value));
  };
  const handleToggleSpecies = (value: string) => {
    setSpeciesFilter((prev) => toggleValue(prev, value));
  };
  const handleToggleState = (value: string) => {
    setStateFilter((prev) => toggleValue(prev, value));
  };

  const handleClearFilters = () => {
    setStatusFilter(new Set());
    setSpeciesFilter(new Set());
    setStateFilter(new Set());
  };

  return (
    <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-[0_20px_70px_-35px_rgba(0,0,0,1)]">
      <div className="flex flex-col gap-3">
        <p className="text-xs uppercase tracking-[0.4em] text-white/60">Explora la red</p>
        <h2 className="text-3xl font-semibold text-white">Todos los avisos activos</h2>
        <p className="text-sm text-white/70">
          Usa los filtros para centrar tu búsqueda de mascotas en adopción o reportadas como perdidas.
        </p>
      </div>

      <AlgoliaSearchBar className="mt-6" onQueryChange={setQuery} />

      <div className="mt-6 flex flex-col gap-6 lg:flex-row">
        <aside className="w-full rounded-2xl border border-white/10 bg-slate-950/60 p-5 lg:w-64">
          <header className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-white/50">Filtros</p>
              <p className="text-sm text-white/70">{activeFilters || "Sin"} filtros activos</p>
            </div>
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-xs font-semibold text-emerald-300 transition hover:text-emerald-200"
            >
              Limpiar
            </button>
          </header>

          <FilterGroup title="Estado">
            {statusOptions.map((value) => (
              <FilterBadge
                key={value}
                label={statusLabels[value]}
                active={statusFilter.has(value)}
                onClick={() => handleToggleStatus(value)}
              />
            ))}
          </FilterGroup>

          <FilterGroup title="Especie">
            {uniqueSpecies.map((value) => (
              <FilterBadge
                key={value}
                label={value}
                active={speciesFilter.has(value)}
                onClick={() => handleToggleSpecies(value)}
              />
            ))}
          </FilterGroup>

          <FilterGroup title="Ciudad / Estado">
            {uniqueStates.map((value) => (
              <FilterBadge
                key={value}
                label={value}
                active={stateFilter.has(value)}
                onClick={() => handleToggleState(value)}
              />
            ))}
          </FilterGroup>
        </aside>

        <div className="flex-1">
          <div className="flex flex-col gap-2 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-white/70">
              Mostrando <span className="font-semibold text-white">{filteredPets.length}</span> de {" "}
              <span className="text-white/60">{pets.length}</span> avisos disponibles
              {query ? ` para "${query}"` : ""}.
            </p>
            {activeFilters > 0 && (
              <div className="text-xs text-white/60">{activeFilters} filtros aplicados</div>
            )}
          </div>

          {filteredPets.length ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPets.map((pet) => (
                <PetMosaicCard key={pet.id} pet={pet} />
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-white/70">
              <p className="text-lg font-semibold text-white">Sin coincidencias</p>
              <p className="mt-2 text-sm text-white/60">
                Ajusta la búsqueda o desmarca filtros para ver más mascotas disponibles.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function toggleValue<T>(current: Set<T>, value: T) {
  const next = new Set(current);
  if (next.has(value)) {
    next.delete(value);
  } else {
    next.add(value);
  }
  return next;
}

type FilterGroupProps = {
  title: string;
  children: ReactNode;
};

function FilterGroup({ title, children }: FilterGroupProps) {
  return (
    <div className="mt-6">
      <p className="text-xs uppercase tracking-[0.4em] text-white/50">{title}</p>
      <div className="mt-3 flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

type FilterBadgeProps = {
  label: string;
  active: boolean;
  onClick: () => void;
};

function FilterBadge({ label, active, onClick }: FilterBadgeProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
        active
          ? "border-emerald-300/60 bg-emerald-300/10 text-emerald-100"
          : "border-white/15 text-white/60 hover:border-white/40 hover:text-white"
      }`}
    >
      {label}
    </button>
  );
}

type PetMosaicCardProps = {
  pet: FeaturedPet;
};

function PetMosaicCard({ pet }: PetMosaicCardProps) {
  return (
    <Link
      to={`/mascotas/${pet.id}`}
      className="group relative flex min-h-[360px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-950/70 p-3 shadow-black/40 transition hover:-translate-y-1 hover:border-emerald-300/40 hover:shadow-[0_30px_60px_-35px_rgba(16,185,129,0.7)]"
    >
      <div className="relative h-40 w-full overflow-hidden rounded-xl">
        <img
          src={pet.photoUrl}
          alt={pet.name}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <span className="absolute left-3 top-3 rounded-full bg-slate-950/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.3em] text-white">
          {statusLabels[pet.status]}
        </span>
      </div>
      <div className="mt-3 flex flex-1 flex-col gap-2">
        <p className="text-xs uppercase tracking-[0.3em] text-white/60">
          {pet.species} · {pet.breed}
        </p>
        <h3 className="text-xl font-semibold text-white">{pet.name}</h3>
        <p className="text-sm text-white/70">
          {pet.lastSeen.city}, {pet.lastSeen.state}
        </p>
        <div className="flex flex-wrap gap-2 text-xs text-white/70">
          {pet.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="rounded-full bg-white/5 px-2 py-1">
              {tag}
            </span>
          ))}
        </div>
        <div className="mt-auto flex items-center justify-between text-sm">
          <span className={statusBadge[pet.status]}>{pet.status === "lost" ? "Se busca" : "Adopción"}</span>
          <span className="text-white/60">{pet.contact.name}</span>
        </div>
      </div>
    </Link>
  );
}
