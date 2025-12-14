import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, type MouseEvent } from "react";
import {
  Form,
  Link,
  redirect,
  useActionData,
  useLoaderData,
  useNavigate,
  useNavigation,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "react-router";

import { useSupabaseSession } from "~/hooks/use-supabase-session";
import type { FeaturedPet } from "~/features/home/types";
import {
  deletePetListing,
  fetchPetById,
  fetchPetsByIds,
  updatePetListing,
} from "~/services/pets/algolia.server";
import { getSupabaseServerClient } from "~/services/auth/supabase.server";

export const meta: MetaFunction = () => [
  { title: "Huellitas · Mis publicaciones" },
  {
    name: "description",
    content: "Panel personal para editar o eliminar tus reportes compartidos.",
  },
];

type PublicationEntry = {
  pet: FeaturedPet;
  createdAt?: string | null;
};

type LoaderData = {
  entries: PublicationEntry[];
  error?: string;
};

export async function loader({ request }: LoaderFunctionArgs) {
  const headers = new Headers();
  const supabase = getSupabaseServerClient(request, headers);

  if (!supabase) {
    return Response.json<LoaderData>(
      {
        entries: [],
        error:
          "Supabase no está configurado. Define VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY para administrar tus publicaciones.",
      },
      { headers },
    );
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    return Response.json<LoaderData>(
      { entries: [], error: "No pudimos validar tu sesión en Supabase." },
      { headers },
    );
  }

  if (!user) {
    throw redirect("/acceso", { headers });
  }

  const { data: logRows, error: logError } = await supabase
    .from("user_publications")
    .select("publication_id, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (logError) {
    console.error("Supabase user_publications query failed", logError);
    return Response.json<LoaderData>(
      { entries: [], error: "No pudimos obtener tus publicaciones. Intenta más tarde." },
      { headers },
    );
  }

  const publicationIds = (logRows ?? []).map((row) => row.publication_id).filter(Boolean);
  const pets = await fetchPetsByIds(publicationIds);
  const petMap = new Map(pets.map((pet) => [pet.id, pet]));

  const entries: PublicationEntry[] = (logRows ?? [])
    .map((row) => {
      const pet = petMap.get(row.publication_id);
      if (!pet) {
        return null;
      }
      return { pet, createdAt: row.created_at };
    })
    .filter(Boolean) as PublicationEntry[];

  return Response.json<LoaderData>({ entries }, { headers });
}

export async function action({ request }: ActionFunctionArgs) {
  const headers = new Headers();
  const supabase = getSupabaseServerClient(request, headers);

  if (!supabase) {
    return Response.json({ error: "Supabase no está configurado." }, { status: 500, headers });
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    return Response.json({ error: "No pudimos validar tu sesión." }, { status: 500, headers });
  }

  if (!user) {
    return redirect("/acceso", { headers });
  }

  const formData = await request.formData();
  const read = (value: FormDataEntryValue | null) => (typeof value === "string" ? value.trim() : "");
  const intent = read(formData.get("intent"));
  const petId = read(formData.get("petId"));

  if (!intent || !petId) {
    return Response.json({ error: "Petición inválida." }, { status: 400, headers });
  }

  const ownsPublication = await userOwnsPublication(supabase, user.id, petId);
  if (!ownsPublication) {
    return Response.json({ error: "No tienes permisos para modificar esta publicación." }, { status: 403, headers });
  }

  if (intent === "delete") {
    const deleted = await deletePetListing(petId);
    if (!deleted) {
      return Response.json({ error: "No pudimos eliminar la publicación en Algolia." }, { status: 500, headers });
    }

    const { error: deleteLogError } = await supabase
      .from("user_publications")
      .delete()
      .eq("user_id", user.id)
      .eq("publication_id", petId);

    if (deleteLogError) {
      console.error("Supabase log delete failed", deleteLogError);
    }

    return Response.json({ message: "Publicación eliminada correctamente." }, { headers });
  }

  if (intent === "update") {
    const currentPet = await fetchPetById(petId);
    if (!currentPet) {
      return Response.json({ error: "No encontramos esta publicación en Algolia." }, { status: 404, headers });
    }

    const status = read(formData.get("status")) === "adoption" ? "adoption" : "lost";
    const description = read(formData.get("description")) || currentPet.description;
    const contactName = read(formData.get("contactName")) || currentPet.contact.name;
    const contactPhone = read(formData.get("contactPhone")) || currentPet.contact.phone;
    const lastSeenCity = read(formData.get("lastSeenCity")) || currentPet.lastSeen.city;
    const lastSeenState = read(formData.get("lastSeenState")) || currentPet.lastSeen.state;
    const lastSeenReference = read(formData.get("lastSeenReference")) || currentPet.lastSeen.reference;
    const tagsInput = read(formData.get("tags"));
    const tags = tagsInput
      ? tagsInput
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean)
      : currentPet.tags;

    const updated = await updatePetListing(petId, {
      status,
      description,
      contactName,
      contactPhone,
      lastSeenCity,
      lastSeenState,
      lastSeenReference,
      tags,
      updatedAt: new Date().toISOString(),
    });

    if (!updated) {
      return Response.json({ error: "No pudimos guardar los cambios en Algolia." }, { status: 500, headers });
    }

    return Response.json({ message: "Cambios guardados correctamente." }, { headers });
  }

  return Response.json({ error: "Operación no soportada." }, { status: 400, headers });
}

export default function MyPublicationsRoute() {
  const { entries, error: loaderError } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const { session, ready } = useSupabaseSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (ready && !session) {
      navigate("/acceso", { replace: true });
    }
  }, [ready, session, navigate]);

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

  const pendingPetId =
    navigation.state === "submitting" ? navigation.formData?.get("petId")?.toString() : null;
  const pendingIntent =
    navigation.state === "submitting" ? navigation.formData?.get("intent")?.toString() : null;

  const handleDeleteClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (!window.confirm("¿Seguro que deseas eliminar esta publicación?")) {
      event.preventDefault();
    }
  };

  if (!entries.length) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-white sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-3xl rounded-3xl border border-white/10 bg-gradient-to-b from-slate-900/80 to-slate-950/90 p-10 text-center shadow-[0_40px_120px_-60px_rgba(16,185,129,0.6)]">
          {loaderError && (
            <div className="mb-6 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 text-sm text-amber-100">
              {loaderError}
            </div>
          )}
          <p className="text-xs uppercase tracking-[0.5em] text-emerald-300">Panel personal</p>
          <h1 className="mt-4 text-3xl font-semibold sm:text-4xl">Todavía no publicaste nada</h1>
          <p className="mt-3 text-sm text-white/70">
            Cuando compartas tu primer reporte, podrás volver aquí para actualizarlo, pausar la búsqueda o
            cerrarla. Mientras tanto, crea una publicación y activa a la comunidad.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-center">
            <Link
              to="/publicar"
              className="rounded-full border border-emerald-300/70 px-6 py-3 text-sm font-semibold text-emerald-100 transition hover:border-emerald-200 hover:text-emerald-50"
            >
              + Crear mi primera publicación
            </Link>
            <Link
              to="/"
              className="rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white transition hover:border-white/60"
            >
              ← Regresar al inicio
            </Link>
          </div>
          <ul className="mt-8 grid gap-4 text-left text-sm text-white/70 sm:grid-cols-2">
            <li className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-white font-semibold">Administra en un solo lugar</p>
              <p className="mt-1 text-xs text-white/60">
                Edita tu historia, contactos y estado cuando necesites ajustar la información.
              </p>
            </li>
            <li className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-white font-semibold">Cierra o reactiva reportes</p>
              <p className="mt-1 text-xs text-white/60">
                Usa este panel para pausar búsquedas, marcar adopciones exitosas o eliminar reportes.
              </p>
            </li>
          </ul>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-white sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl space-y-8">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-emerald-300">Panel personal</p>
            <h1 className="text-3xl font-semibold sm:text-4xl">Mis publicaciones</h1>
            <p className="text-sm text-white/70">
              Edita, actualiza o elimina los reportes que has compartido con la red.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/"
              className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:border-white/60"
            >
              ← Volver al panel
            </Link>
            <Link
              to="/publicar"
              className="rounded-full border border-emerald-300/40 px-4 py-2 text-sm font-semibold text-emerald-200 transition hover:border-emerald-200/80"
            >
              + Nueva publicación
            </Link>
          </div>
        </header>

        {loaderError && (
          <div className="rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 text-sm text-amber-100">
            {loaderError}
          </div>
        )}

        {actionData?.error && (
          <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-100">
            {actionData.error}
          </div>
        )}
        {actionData?.message && (
          <div className="rounded-2xl border border-emerald-300/40 bg-emerald-300/10 p-4 text-sm text-emerald-100">
            {actionData.message}
          </div>
        )}

        <div className="space-y-6">
          {entries.map(({ pet, createdAt }) => {
            const isUpdating = pendingPetId === pet.id && pendingIntent === "update";
            const isDeleting = pendingPetId === pet.id && pendingIntent === "delete";

            return (
              <article
                key={pet.id}
                className="rounded-3xl border border-white/15 bg-white/5 p-6 shadow-[0_25px_60px_-35px_rgba(0,0,0,1)]"
              >
                <div className="flex flex-col gap-4 md:flex-row">
                  <div className="h-40 w-full overflow-hidden rounded-2xl md:w-56">
                    <img
                      src={pet.photoUrl}
                      alt={pet.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.3em] text-white/60">
                      <span>{pet.species}</span>
                      <span>·</span>
                      <span>{pet.breed}</span>
                    </div>
                    <h2 className="text-2xl font-semibold text-white">{pet.name}</h2>
                    <p className="text-sm text-white/70">
                      Registro creado {createdAt ? new Date(createdAt).toLocaleString() : "sin fecha"}
                    </p>
                    <p className="text-sm text-white/70">
                      {pet.lastSeen.city}, {pet.lastSeen.state}
                    </p>
                  </div>
                </div>

                <Form method="post" className="mt-6 grid gap-4 md:grid-cols-2">
                  <input type="hidden" name="petId" value={pet.id} />
                  <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
                    Estado
                    <select
                      name="status"
                      defaultValue={pet.status}
                      className="mt-2 w-full rounded-2xl border border-white/15 bg-slate-950/40 px-3 py-2 text-sm text-white"
                    >
                      <option value="lost" className="text-slate-900">
                        Buscando
                      </option>
                      <option value="adoption" className="text-slate-900">
                        Adopción
                      </option>
                    </select>
                  </label>
                  <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
                    Ciudad / Estado
                    <div className="mt-2 grid gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        name="lastSeenCity"
                        defaultValue={pet.lastSeen.city}
                        className="w-full rounded-2xl border border-white/15 bg-slate-950/40 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        name="lastSeenState"
                        defaultValue={pet.lastSeen.state}
                        className="w-full rounded-2xl border border-white/15 bg-slate-950/40 px-3 py-2 text-sm"
                      />
                    </div>
                  </label>
                  <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60 md:col-span-2">
                    Referencia / descripción breve
                    <textarea
                      name="lastSeenReference"
                      defaultValue={pet.lastSeen.reference}
                      className="mt-2 w-full rounded-2xl border border-white/15 bg-slate-950/40 px-3 py-2 text-sm"
                      rows={2}
                    />
                  </label>
                  <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60 md:col-span-2">
                    Historia completa
                    <textarea
                      name="description"
                      defaultValue={pet.description}
                      className="mt-2 w-full rounded-2xl border border-white/15 bg-slate-950/40 px-3 py-2 text-sm"
                      rows={4}
                    />
                  </label>
                  <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
                    Contacto (nombre)
                    <input
                      type="text"
                      name="contactName"
                      defaultValue={pet.contact.name}
                      className="mt-2 w-full rounded-2xl border border-white/15 bg-slate-950/40 px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
                    Contacto (teléfono)
                    <input
                      type="text"
                      name="contactPhone"
                      defaultValue={pet.contact.phone}
                      className="mt-2 w-full rounded-2xl border border-white/15 bg-slate-950/40 px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60 md:col-span-2">
                    Etiquetas (separadas por comas)
                    <input
                      type="text"
                      name="tags"
                      defaultValue={pet.tags.join(", ")}
                      className="mt-2 w-full rounded-2xl border border-white/15 bg-slate-950/40 px-3 py-2 text-sm"
                    />
                  </label>

                  <div className="flex flex-wrap gap-3 md:col-span-2">
                    <button
                      type="submit"
                      name="intent"
                      value="update"
                      className="rounded-full border border-emerald-300/50 px-6 py-2 text-sm font-semibold text-emerald-200 transition hover:border-emerald-200"
                      disabled={isUpdating}
                    >
                      {isUpdating ? "Guardando…" : "Guardar cambios"}
                    </button>
                    <button
                      type="submit"
                      name="intent"
                      value="delete"
                      onClick={handleDeleteClick}
                      className="rounded-full border border-red-400/60 px-6 py-2 text-sm font-semibold text-red-200 transition hover:border-red-200"
                      disabled={isDeleting}
                    >
                      {isDeleting ? "Eliminando…" : "Eliminar"}
                    </button>
                  </div>
                </Form>
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}

async function userOwnsPublication(supabase: SupabaseClient, userId: string, publicationId: string) {
  const { data, error } = await supabase
    .from("user_publications")
    .select("publication_id")
    .eq("user_id", userId)
    .eq("publication_id", publicationId)
    .maybeSingle();

  if (error) {
    console.error("Supabase ownership check failed", error);
    return false;
  }

  return Boolean(data);
}
