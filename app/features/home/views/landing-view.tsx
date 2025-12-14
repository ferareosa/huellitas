
import { PetCarousel } from "../components/pet-carousel";
import { PetDiscoverySection } from "../components/pet-discovery-section";
import { RequestsPanel } from "../components/requests-panel";
import { Navbar } from "../components/navbar";
import { usePetCarousel } from "../hooks/use-pet-carousel";
import type { FeaturedPet } from "../types";
import { useNavigate } from "react-router";

type LandingViewProps = {
  carouselPets: FeaturedPet[];
  mosaicPets: FeaturedPet[];
  onLogoutRequest?: () => void;
};

export function LandingView({ carouselPets, mosaicPets, onLogoutRequest }: LandingViewProps) {
  const { activeIndex, trackStyle, next, prev } = usePetCarousel(carouselPets);
  const navigate = useNavigate();

  const handleLogoutRequest = onLogoutRequest ?? (() => navigate("/acceso"));

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-12 sm:px-6 lg:gap-16 lg:py-16">
        <Navbar onLogoutRequest={handleLogoutRequest} />

        <section className="grid gap-6 md:gap-8 justify-center">
          <PetCarousel
            pets={carouselPets}
            activeIndex={activeIndex}
            trackStyle={trackStyle}
            onNext={next}
            onPrev={prev}
          />
        </section>

        <section className="flex flex-col justify-center">
          <RequestsPanel />
        </section>

        <PetDiscoverySection pets={mosaicPets} />
      </div>
    </main>
  );
}
