import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import algoliasearch, { type SearchIndex } from "algoliasearch/lite";
import { Link } from "react-router";

type Suggestion = {
  objectID: string;
  name?: string;
  status?: string;
  lastSeenCity?: string;
  lastSeenState?: string;
};

type AlgoliaSearchBarProps = {
  className?: string;
  onQueryChange?: (value: string) => void;
};

export function AlgoliaSearchBar({ className, onQueryChange }: AlgoliaSearchBarProps) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const index = useMemo<SearchIndex | null>(() => {
    if (typeof window === "undefined") {
      return null;
    }

    const appId = import.meta.env.VITE_ALGOLIA_APP_ID;
    const apiKey = import.meta.env.VITE_ALGOLIA_SEARCH_KEY ?? import.meta.env.VITE_ALGOLIA_API_KEY;
    const indexName = import.meta.env.VITE_ALGOLIA_INDEX_NAME;

    if (!appId || !apiKey || !indexName) {
      return null;
    }

    return algoliasearch(appId, apiKey).initIndex(indexName);
  }, []);

  useEffect(() => {
    if (!index) {
      return;
    }

    if (query.trim().length < 2) {
      setHits([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    let active = true;
    const timer = window.setTimeout(() => {
      index
        .search<Suggestion>(query, { hitsPerPage: 5 })
        .then((response) => {
          if (!active) {
            return;
          }
          setHits(response.hits);
        })
        .catch((err) => {
          if (!active) {
            return;
          }
          console.error("Algolia instant search failed", err);
          setError("No se pudo conectar con Algolia");
        })
        .finally(() => {
          if (!active) {
            return;
          }
          setLoading(false);
        });
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [index, query]);

  const disabledMessage =
    !index &&
    "Configura VITE_ALGOLIA_APP_ID, VITE_ALGOLIA_SEARCH_KEY (o VITE_ALGOLIA_API_KEY) y VITE_ALGOLIA_INDEX_NAME para usar la búsqueda.";

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setQuery(value);
    onQueryChange?.(value);
  };

  return (
    <div
      className={`rounded-3xl border border-white/15 bg-white/5 p-4 shadow-lg shadow-black/10 ${className ?? ""}`}
    >
      <div className="relative mt-2">
        <span
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/50"
          aria-hidden
        >
          🔍
        </span>
        <input
          id="algolia-search"
          type="search"
          placeholder="Ej. Luna, CDMX, adopción"
          value={query}
          onChange={handleChange}
          disabled={!index}
          className="w-full rounded-2xl border border-white/20 bg-slate-900/40 px-11 py-3 text-sm text-white outline-none transition focus:border-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
        />
        {loading && (
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-white/60">
            Buscando…
          </span>
        )}
      </div>

      {disabledMessage && (
        <p className="mt-3 text-xs text-amber-200/80">{disabledMessage}</p>
      )}

      {Boolean(hits.length) && (
        <ul className="mt-3 space-y-2 rounded-2xl border border-white/10 bg-white/5 p-3 text-sm text-white">
          {hits.map((hit) => (
            <li key={hit.objectID} className="rounded-xl bg-white/5">
              <Link
                to={`/mascotas/${hit.objectID}`}
                className="block rounded-xl px-3 py-2 transition hover:bg-white/10"
                onClick={() => {
                  setQuery("");
                  onQueryChange?.("");
                }}
              >
                <p className="font-semibold">{hit.name ?? "Sin nombre"}</p>
                <p className="text-xs text-white/60">
                  {hit.lastSeenCity ?? "Ciudad"}, {hit.lastSeenState ?? "Estado"} ·
                  {" "}
                  {hit.status === "adoption" ? "Adopción" : "Búsqueda"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {error && !disabledMessage && (
        <p className="mt-3 text-xs text-amber-200/80">{error}</p>
      )}
    </div>
  );
}
