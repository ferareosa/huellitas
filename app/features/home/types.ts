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
  updatedAt?: string;
};
