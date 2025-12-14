import type { FeaturedPet } from "~/features/home/types";
import { fetchAllFeaturedPets } from "./algolia.server";

const fallbackPets: FeaturedPet[] = [
  {
    id: "hl-azul",
    name: "Azul",
    status: "lost",
    species: "Perro",
    breed: "Border Collie",
    age: "2 años",
    description:
      "Se soltó durante su paseo en la Condesa. Es muy dócil y responde a juguetes con sonido.",
    tags: ["cariñoso", "microchip", "collar azul"],
    photoUrl:
      "https://images.unsplash.com/photo-1507146426996-ef05306b995a?auto=format&fit=crop&w=1200&q=80",
    contact: { name: "Claudia", phone: "+52 55 8888 2222" },
    lastSeen: {
      city: "Ciudad de México",
      state: "CDMX",
      country: "México",
      reference: "Parque México, entrada Sonora",
      coordinates: { lat: 19.414749, lng: -99.166077 },
    },
    updatedAt: "2024-04-01T10:00:00.000Z",
  },
  {
    id: "hl-luna",
    name: "Luna",
    status: "adoption",
    species: "Gato",
    breed: "Doméstico de pelo corto",
    age: "1 año",
    description:
      "Rescatada después de una tormenta. Busca un hogar paciente y con ventanas seguras.",
    tags: ["esterilizada", "interior"],
    photoUrl:
      "https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=1200&q=80",
    contact: { name: "Refugio Patitas", phone: "+52 81 4433 9988" },
    lastSeen: {
      city: "Monterrey",
      state: "NL",
      country: "México",
      reference: "Zona Obispado, refugio temporal",
      coordinates: { lat: 25.670265, lng: -100.353294 },
    },
    updatedAt: "2024-04-05T12:00:00.000Z",
  },
  {
    id: "hl-mango",
    name: "Mango",
    status: "lost",
    species: "Perro",
    breed: "Golden Retriever",
    age: "4 años",
    description:
      "Se escapó durante un viaje familiar. Lleva arnés naranja y responde cuando escuchan su nombre.",
    tags: ["amigable", "arnés naranja", "microchip"],
    photoUrl:
      "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1200&q=80",
    contact: { name: "Familia Díaz", phone: "+52 33 1122 3344" },
    lastSeen: {
      city: "Guadalajara",
      state: "Jalisco",
      country: "México",
      reference: "Bosque Los Colomos, zona de andadores",
      coordinates: { lat: 20.70332, lng: -103.38717 },
    },
    updatedAt: "2024-03-20T09:00:00.000Z",
  },
  {
    id: "hl-kiwi",
    name: "Kiwi",
    status: "adoption",
    species: "Perico",
    breed: "Periquito australiano",
    age: "6 meses",
    description:
      "Nació en rescate y convive con niños. Ideal para familias que buscan su primera mascota.",
    tags: ["verificado vet", "come frutas"],
    photoUrl:
      "https://images.unsplash.com/photo-1501706362039-c06b2d715385?auto=format&fit=crop&w=1200&q=80",
    contact: { name: "Hogar Alitas", phone: "+52 55 9000 1212" },
    lastSeen: {
      city: "Querétaro",
      state: "Qro",
      country: "México",
      reference: "Centro de adopciones Huellitas",
      coordinates: { lat: 20.582813, lng: -100.401626 },
    },
    updatedAt: "2024-04-10T14:30:00.000Z",
  },
];

export type HomeLoaderData = {
  carouselPets: FeaturedPet[];
  mosaicPets: FeaturedPet[];
};

export async function homeLoader(): Promise<HomeLoaderData> {
  const pets = (await fetchAllFeaturedPets()) ?? fallbackPets;
  const ordered = sortPetsByFreshness(pets);
  return {
    carouselPets: ordered.slice(0, 6),
    mosaicPets: ordered,
  };
}

function sortPetsByFreshness(pets: FeaturedPet[]): FeaturedPet[] {
  return [...pets].sort((a, b) => {
    const timeA = a.updatedAt ? Date.parse(a.updatedAt) : 0;
    const timeB = b.updatedAt ? Date.parse(b.updatedAt) : 0;
    return timeB - timeA;
  });
}
