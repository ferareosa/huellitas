import type { FeaturedPet } from "~/features/home/types";
import { fetchPetById } from "./algolia.server";

export type PetDetailLoaderData = { pet: FeaturedPet };

export async function petDetailLoader(petId: string): Promise<PetDetailLoaderData | null> {
  const pet = await fetchPetById(petId);
  if (!pet) {
    return null;
  }

  return { pet };
}
