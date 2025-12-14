import { useEffect, useRef } from "react";
import type { Map, Marker, LatLngExpression } from "leaflet";
import "leaflet/dist/leaflet.css";

export type Coordinates = {
  lat: number;
  lng: number;
};

type LocationPickerMapProps = {
  value: Coordinates | null;
  defaultCenter?: Coordinates;
  onChange: (coords: Coordinates) => void;
};

export function LocationPickerMap({ value, defaultCenter, onChange }: LocationPickerMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);

  const placeMarker = (coords: Coordinates) => {
    if (!mapRef.current || !leafletRef.current) return;

    if (!markerRef.current) {
      markerRef.current = leafletRef.current.marker(coords).addTo(mapRef.current);
    } else {
      markerRef.current.setLatLng(coords as LatLngExpression);
    }

    mapRef.current.panTo(coords as LatLngExpression);
  };

  useEffect(() => {
    let mounted = true;

    async function initMap() {
      const L = await import("leaflet");
      if (!mounted || !containerRef.current) {
        return;
      }

      leafletRef.current = L;

      const icon = L.icon({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        shadowSize: [41, 41],
      });
      L.Marker.prototype.options.icon = icon;

      mapRef.current = L.map(containerRef.current, {
        center: value ?? defaultCenter ?? { lat: 19.432608, lng: -99.133209 },
        zoom: 13,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contribuyentes",
      }).addTo(mapRef.current);

      mapRef.current.on("click", (event) => {
        const coords = { lat: event.latlng.lat, lng: event.latlng.lng };
        placeMarker(coords);
        onChange(coords);
      });

      if (value) {
        placeMarker(value);
      }
    }

    initMap();

    return () => {
      mounted = false;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!value) return;
    placeMarker(value);
  }, [value]);

  useEffect(() => {
    if (!mapRef.current || value || !defaultCenter) {
      return;
    }
    mapRef.current.setView(defaultCenter as LatLngExpression, mapRef.current.getZoom());
  }, [defaultCenter, value]);

  return (
    <div>
      <div
        ref={containerRef}
        className="h-64 w-full rounded-2xl border border-white/10"
        role="application"
        aria-label="Selector de ubicación"
      />
      <p className="mt-2 text-xs text-white/60">
        Haz clic en el mapa para fijar la ubicación exacta y actualizar los campos de latitud/longitud.
      </p>
    </div>
  );
}
