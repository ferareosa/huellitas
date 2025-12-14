import type { SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { useEffect, useState, type ChangeEvent } from "react";
import {
  Form,
  Link,
  redirect,
  useActionData,
  useNavigate,
  useNavigation,
  type ActionFunctionArgs,
  type MetaFunction,
} from "react-router";

import { LocationPickerMap, type Coordinates } from "~/features/publication/location-picker";
import { useSupabaseSession } from "~/hooks/use-supabase-session";
import { getAlgoliaIndex } from "~/services/pets/algolia.server";
import { getSupabaseServerClient } from "~/services/auth/supabase.server";

const cordobaCenter: Coordinates = { lat: -31.4201, lng: -64.1888 };

type PublicationFormState = {
  type: "lost" | "adoption";
  name: string;
  species: string;
  breed: string;
  description: string;
  tags: string;
  contactName: string;
  contactPhone: string;
  lastSeenCity: string;
  lastSeenState: string;
  lastSeenCountry: string;
  lastSeenReference: string;
  latitude: string;
  longitude: string;
  photoUrl: string;
  photoData: string;
};

const initialForm: PublicationFormState = {
  type: "lost",
  name: "",
  species: "",
  breed: "",
  description: "",
  tags: "",
  contactName: "",
  contactPhone: "",
  lastSeenCity: "",
  lastSeenState: "",
  lastSeenCountry: "Argentina",
  lastSeenReference: "",
  latitude: "",
  longitude: "",
  photoUrl: "",
  photoData: "",
};

export const meta: MetaFunction = () => [
  { title: "Huellitas · Nueva publicación" },
  {
    name: "description",
    content:
      "Formulario para reportar una mascota perdida o abrir un proceso de adopción dentro de la red Huellitas.",
  },
];

export async function action({ request }: ActionFunctionArgs) {
  const responseHeaders = new Headers();
  const supabase = getSupabaseServerClient(request, responseHeaders);
  if (!supabase) {
    return Response.json(
      { error: "Supabase no está configurado. Agrega tus llaves en el entorno." },
      { status: 500, headers: responseHeaders },
    );
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    console.error("Supabase auth error", userError);
    return Response.json(
      { error: "No pudimos validar tu sesión." },
      { status: 500, headers: responseHeaders },
    );
  }

  if (!user) {
    return redirect("/acceso", { headers: responseHeaders });
  }

  const formData = await request.formData();
  const read = (value: FormDataEntryValue | null) => (typeof value === "string" ? value.trim() : "");

  const type = read(formData.get("type")) === "adoption" ? "adoption" : "lost";
  const name = read(formData.get("name"));
  const species = read(formData.get("species"));
  const breed = read(formData.get("breed"));
  const description = read(formData.get("description"));
  const tagsRaw = read(formData.get("tags"));
  const contactName = read(formData.get("contactName"));
  const contactPhone = read(formData.get("contactPhone"));
  const lastSeenCity = read(formData.get("lastSeenCity"));
  const lastSeenState = read(formData.get("lastSeenState"));
  const lastSeenCountry = read(formData.get("lastSeenCountry")) || "Argentina";
  const lastSeenReference = read(formData.get("lastSeenReference"));
  const latitudeValue = Number(formData.get("latitude"));
  const longitudeValue = Number(formData.get("longitude"));
  const photoData = read(formData.get("photoData"));
  const photoUrlInput = read(formData.get("photoUrl"));

  if (
    !name ||
    !species ||
    !description ||
    !contactName ||
    !contactPhone ||
    !lastSeenCity ||
    !lastSeenState ||
    !lastSeenReference
  ) {
    return Response.json(
      { error: "Completa todos los campos obligatorios." },
      { status: 400, headers: responseHeaders },
    );
  }

  const tags = tagsRaw
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

  const hasCoordinates = Number.isFinite(latitudeValue) && Number.isFinite(longitudeValue);
  const photoUrl =
    photoData ||
    photoUrlInput ||
    "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=1200&q=80";

  const index = getAlgoliaIndex();
  if (!index) {
    return Response.json(
      { error: "Algolia no está configurado. Comprueba ALGOLIA_APP_ID/API_KEY/INDEX_NAME." },
      { status: 500, headers: responseHeaders },
    );
  }

  const objectID = randomUUID();
  const timestamp = new Date().toISOString();

  await index.saveObject({
    objectID,
    name,
    status: type,
    species,
    breed,
    description,
    tags,
    photoUrl,
    contactName,
    contactPhone,
    lastSeenCity,
    lastSeenState,
    lastSeenCountry,
    lastSeenReference,
    createdAt: timestamp,
    updatedAt: timestamp,
    _geoloc: hasCoordinates ? { lat: latitudeValue, lng: longitudeValue } : undefined,
  });

  await recordUserPublication(supabase, user.id, objectID, timestamp);

  return redirect(`/mascotas/${objectID}`, { headers: responseHeaders });
}

async function recordUserPublication(
  supabase: SupabaseClient,
  userId: string,
  publicationId: string,
  createdAt: string,
) {
  const { error } = await supabase.from("user_publications").insert({
    user_id: userId,
    publication_id: publicationId,
    created_at: createdAt,
  });

  if (error) {
    console.error("Supabase user publication log failed", error);
  }
}

export default function PublicationRoute() {
  const navigate = useNavigate();
  const { session, ready } = useSupabaseSession();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  const [formData, setFormData] = useState(initialForm);
  const [mapCenter, setMapCenter] = useState<Coordinates>(cordobaCenter);
  const [photoError, setPhotoError] = useState<string | null>(null);

  useEffect(() => {
    if (ready && !session) {
      navigate("/acceso", { replace: true });
    }
  }, [ready, session, navigate]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const updateDefaults = (coords: Coordinates) => {
      setMapCenter(coords);
      setFormData((prev) => {
        if (prev.latitude && prev.longitude) {
          return prev;
        }
        return {
          ...prev,
          latitude: coords.lat.toFixed(6),
          longitude: coords.lng.toFixed(6),
        };
      });
    };

    if (!navigator.geolocation) {
      updateDefaults(cordobaCenter);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        updateDefaults({ lat: position.coords.latitude, lng: position.coords.longitude });
      },
      () => updateDefaults(cordobaCenter),
      { enableHighAccuracy: true, timeout: 5000 },
    );
  }, []);

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "photoUrl" ? { photoData: "" } : {}),
    }));
  };

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      setPhotoError(null);
      setFormData((prev) => ({ ...prev, photoData: "" }));
      return;
    }

    if (!file.type.startsWith("image/")) {
      setPhotoError("Selecciona un archivo de imagen válido.");
      return;
    }

    const maxBytes = 4 * 1024 * 1024;
    if (file.size > maxBytes) {
      setPhotoError("La imagen debe pesar menos de 4 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      setPhotoError(null);
      setFormData((prev) => ({ ...prev, photoData: result, photoUrl: "" }));
    };
    reader.readAsDataURL(file);
  };

  const handleCoordinateSelect = (coords: Coordinates) => {
    setFormData((prev) => ({
      ...prev,
      latitude: coords.lat.toFixed(6),
      longitude: coords.lng.toFixed(6),
    }));
  };

  const parsedCoordinates: Coordinates | null = (() => {
    const lat = Number(formData.latitude);
    const lng = Number(formData.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return null;
    }
    return { lat, lng };
  })();

  if (!ready) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <p className="text-sm text-white/70">Verificando sesión...</p>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <p className="text-sm text-white/70">Redirigiendo a acceso seguro...</p>
      </main>
    );
  }

  const photoPreview = formData.photoData || formData.photoUrl || null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-white sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-4xl space-y-8">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-emerald-300">Nueva publicación</p>
            <h1 className="text-3xl font-semibold sm:text-4xl">Comparte tu reporte</h1>
            <p className="text-sm text-white/70">
              Registra todos los detalles para activar la red colaborativa de Huellitas.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:border-white/60"
          >
            ← Volver al panel
          </Link>
        </header>

        <Form method="post" className="space-y-6 rounded-3xl border border-white/15 bg-white/5 p-6" encType="multipart/form-data">
          <input type="hidden" name="photoData" value={formData.photoData} />

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
              Tipo de publicación
              <select
                name="type"
                value={formData.type}
                onChange={handleChange}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2 text-sm text-white"
              >
                <option value="lost" className="text-slate-900">
                  Mascota perdida
                </option>
                <option value="adoption" className="text-slate-900">
                  Adopción
                </option>
              </select>
            </label>
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
              Nombre de la mascota
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2 text-sm"
                placeholder="Ej. Luna"
                required
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
              Especie
              <input
                type="text"
                name="species"
                value={formData.species}
                onChange={handleChange}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2 text-sm"
                placeholder="Perro, gato, ave"
                required
              />
            </label>
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
              Raza
              <input
                type="text"
                name="breed"
                value={formData.breed}
                onChange={handleChange}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2 text-sm"
                placeholder="Cruza, mestizo, etc."
              />
            </label>
          </div>

          <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
            Descripción
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/30 px-3 py-2 text-sm"
              rows={4}
              placeholder="Detalla señales particulares, collar, comportamiento, etc."
              required
            />
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
            Etiquetas
            <input
              type="text"
              name="tags"
              value={formData.tags}
              onChange={handleChange}
              className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2 text-sm"
              placeholder="Separa con comas: amigable, collar rojo"
            />
          </label>

          <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
              Sube una foto (máx. 4 MB)
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="mt-2 w-full rounded-xl border border-dashed border-white/20 bg-slate-950/20 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
              o pega la URL de la foto
              <input
                type="url"
                name="photoUrl"
                value={formData.photoUrl}
                onChange={handleChange}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2 text-sm"
                placeholder="https://"
              />
            </label>
          </div>

          {photoError && <p className="text-xs text-amber-200">{photoError}</p>}

          {photoPreview && (
            <div className="rounded-2xl border border-white/10 bg-slate-950/20 p-3">
              <p className="text-xs uppercase tracking-[0.3em] text-white/60">Vista previa</p>
              <img
                src={photoPreview}
                alt={`Vista previa de ${formData.name || "la mascota"}`}
                className="mt-2 h-64 w-full rounded-2xl object-cover"
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
              Nombre de contacto
              <input
                type="text"
                name="contactName"
                value={formData.contactName}
                onChange={handleChange}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2 text-sm"
                required
              />
            </label>
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
              Teléfono
              <input
                type="tel"
                name="contactPhone"
                value={formData.contactPhone}
                onChange={handleChange}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2 text-sm"
                placeholder="+54 9 351 ..."
                required
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
              Ciudad
              <input
                type="text"
                name="lastSeenCity"
                value={formData.lastSeenCity}
                onChange={handleChange}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2 text-sm"
                required
              />
            </label>
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
              Provincia / Estado
              <input
                type="text"
                name="lastSeenState"
                value={formData.lastSeenState}
                onChange={handleChange}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2 text-sm"
                required
              />
            </label>
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
              País
              <input
                type="text"
                name="lastSeenCountry"
                value={formData.lastSeenCountry}
                onChange={handleChange}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2 text-sm"
                required
              />
            </label>
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
              Referencia
              <input
                type="text"
                name="lastSeenReference"
                value={formData.lastSeenReference}
                onChange={handleChange}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2 text-sm"
                placeholder="Ej. Plaza San Martín"
                required
              />
            </label>
          </div>

          <div className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/20 p-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
                Ubicación geográfica
              </p>
              <span className="text-xs text-white/50">Haz clic en el mapa o edita manualmente</span>
            </div>
            <LocationPickerMap
              value={parsedCoordinates}
              defaultCenter={mapCenter}
              onChange={handleCoordinateSelect}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
                Latitud
                <input
                  type="number"
                  step="0.000001"
                  name="latitude"
                  value={formData.latitude}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2 text-sm"
                  placeholder="-31.420100"
                />
              </label>
              <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
                Longitud
                <input
                  type="number"
                  step="0.000001"
                  name="longitude"
                  value={formData.longitude}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2 text-sm"
                  placeholder="-64.188800"
                />
              </label>
            </div>
          </div>

          {actionData?.error && (
            <p role="alert" className="text-sm text-amber-200">
              {actionData.error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full bg-emerald-500 py-3 text-sm font-semibold text-white transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? "Publicando..." : "Enviar publicación"}
          </button>
        </Form>
      </div>
    </main>
  );
}
