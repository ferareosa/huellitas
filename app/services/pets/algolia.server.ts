import algoliasearch, { type SearchIndex, type SearchOptions } from "algoliasearch";
import type { FeaturedPet } from "~/features/home/types";

export type AlgoliaPetHit = {
  objectID: string;
  name: string;
  status?: string;
  species?: string;
  breed?: string;
  age?: string;
  description?: string;
  tags?: string[];
  photoUrl?: string;
  contactName?: string;
  contactPhone?: string;
  lastSeenCity?: string;
  lastSeenState?: string;
  lastSeenCountry?: string;
  lastSeenReference?: string;
  _geoloc?: { lat: number; lng: number };
  updatedAt?: string;
  createdAt?: string;
};

export function getAlgoliaIndex(): SearchIndex | null {
  const config = getAlgoliaConfig();
  if (!config) {
    return null;
  }

  return algoliasearch(config.appId, config.apiKey).initIndex(config.indexName);
}

export async function searchFeaturedPets(
  options: SearchOptions,
  query = "",
): Promise<FeaturedPet[] | null> {
  const index = getAlgoliaIndex();
  if (!index) {
    return null;
  }

  try {
    const response = await index.search<AlgoliaPetHit>(query, options);
    const normalized = response.hits.map(normalizeAlgoliaHit).filter(Boolean) as FeaturedPet[];
    return normalized.length ? normalized : null;
  } catch (error) {
    console.warn("Algolia search failed", options, error);
    return null;
  }
}

export async function fetchAllFeaturedPets(): Promise<FeaturedPet[] | null> {
  const index = getAlgoliaIndex();
  if (!index) {
    return null;
  }

  const allPets: FeaturedPet[] = [];

  try {
    await index.browseObjects<AlgoliaPetHit>({
      query: "",
      batch: (batch) => {
        const normalized = batch.map(normalizeAlgoliaHit).filter(Boolean) as FeaturedPet[];
        allPets.push(...normalized);
      },
    });

    return allPets.length ? allPets : null;
  } catch (error) {
    console.warn("Algolia browse failed", error);
    return null;
  }
}

export async function fetchPetById(petId: string): Promise<FeaturedPet | null> {
  const index = getAlgoliaIndex();
  if (!index) {
    return null;
  }

  try {
    const hit = await index.getObject<AlgoliaPetHit>(petId);
    return normalizeAlgoliaHit(hit);
  } catch (error) {
    console.warn(`Algolia could not find pet ${petId}`, error);
    return null;
  }
}

export async function fetchPetsByIds(petIds: string[]): Promise<FeaturedPet[]> {
  if (!petIds.length) {
    return [];
  }

  const index = getAlgoliaIndex();
  if (!index) {
    return [];
  }

  try {
    const { results } = await index.getObjects<AlgoliaPetHit>(petIds);
    return results
      .map((hit) => (hit ? normalizeAlgoliaHit(hit) : null))
      .filter(Boolean) as FeaturedPet[];
  } catch (error) {
    console.warn("Algolia bulk fetch failed", error);
    return [];
  }
}

export function normalizeAlgoliaHit(hit: AlgoliaPetHit): FeaturedPet | null {
  if (!hit.objectID || !hit.name) {
    return null;
  }

  return {
    id: hit.objectID,
    name: hit.name,
    status: hit.status === "adoption" ? "adoption" : "lost",
    species: hit.species ?? "Sin especie",
    breed: hit.breed ?? "Sin raza",
    age: hit.age ?? "Edad no registrada",
    description: hit.description ?? "Aún no contamos con una descripción detallada.",
    tags: hit.tags?.length ? hit.tags : ["sin etiquetas"],
    photoUrl:
      hit.photoUrl ??
      "https://images.unsplash.com/photo-1450778869180-41d0601e046e?auto=format&fit=crop&w=1200&q=80",
    contact: {
      name: hit.contactName ?? "Coordinación Huellitas",
      phone: hit.contactPhone ?? "+52 55 0000 0000",
    },
    lastSeen: {
      city: hit.lastSeenCity ?? "Ciudad por confirmar",
      state: hit.lastSeenState ?? "Estado",
      country: hit.lastSeenCountry ?? "México",
      reference: hit.lastSeenReference ?? "Sin referencia específica",
      coordinates: hit._geoloc,
    },
    updatedAt: hit.updatedAt ?? hit.createdAt,
  };
}

export async function updatePetListing(
  petId: string,
  data: Record<string, unknown>,
): Promise<boolean> {
  const index = getAlgoliaIndex();
  if (!index) {
    return false;
  }

  try {
    await index.partialUpdateObject(
      {
        objectID: petId,
        ...data,
      },
      { createIfNotExists: false },
    );
    return true;
  } catch (error) {
    console.warn(`Algolia update failed for ${petId}`, error);
    return false;
  }
}

export async function deletePetListing(petId: string): Promise<boolean> {
  const index = getAlgoliaIndex();
  if (!index) {
    return false;
  }

  try {
    await index.deleteObject(petId);
    return true;
  } catch (error) {
    console.warn(`Algolia delete failed for ${petId}`, error);
    return false;
  }
}

export function getAlgoliaConfig() {
  const appId = readEnv("ALGOLIA_APP_ID") ?? readEnv("VITE_ALGOLIA_APP_ID");
  const apiKey = readEnv("ALGOLIA_API_KEY") ?? readEnv("VITE_ALGOLIA_API_KEY");
  const indexName = readEnv("ALGOLIA_INDEX_NAME") ?? readEnv("VITE_ALGOLIA_INDEX_NAME");

  if (!appId || !apiKey || !indexName) {
    console.warn(
      "Algolia config missing. Define ALGOLIA_APP_ID/API_KEY/INDEX_NAME (o sus equivalentes VITE_) para obtener datos en vivo.",
    );
    return null;
  }

  return { appId, apiKey, indexName };
}

function readEnv(key: string): string | undefined {
  if (typeof process !== "undefined" && process.env?.[key]) {
    return process.env[key];
  }

  if (typeof import.meta !== "undefined") {
    const metaEnv = (import.meta as ImportMeta).env as Record<string, string | undefined>;
    if (metaEnv?.[key]) {
      return metaEnv[key];
    }
  }

  return undefined;
}
