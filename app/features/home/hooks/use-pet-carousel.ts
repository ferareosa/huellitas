import { useEffect, useMemo, useState, type CSSProperties } from "react";
import type { FeaturedPet } from "../types";

type CarouselState = {
  activePet?: FeaturedPet;
  activeIndex: number;
  next: () => void;
  prev: () => void;
  trackStyle: CSSProperties;
};

export function usePetCarousel(pets: FeaturedPet[]): CarouselState {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (pets.length <= 1) {
      return;
    }
    const id = window.setInterval(() => {
      setIndex((value) => (value + 1) % pets.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, [pets.length]);

  const safeIndex = pets.length ? Math.min(index, pets.length - 1) : 0;

  const next = () => setIndex((value) => (pets.length ? (value + 1) % pets.length : 0));
  const prev = () =>
    setIndex((value) => (pets.length ? (value - 1 + pets.length) % pets.length : 0));

  const trackStyle = useMemo<CSSProperties>(
    () => ({ transform: `translateX(-${safeIndex * 100}%)` }),
    [safeIndex],
  );

  return {
    activePet: pets[safeIndex],
    activeIndex: safeIndex,
    next,
    prev,
    trackStyle,
  };
}
