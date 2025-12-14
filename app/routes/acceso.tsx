import { data, redirect, useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";
import { AuthPage } from "~/features/auth/views/auth-page";
import { getSupabaseServerClient } from "~/services/auth/supabase.server";

export const meta: MetaFunction = () => [
  { title: "Huellitas · Acceso seguro" },
  {
    name: "description",
    content: "Inicia sesión o registra tu cuenta para gestionar reportes y adopciones Huellitas.",
  },
];

type LoaderData = { supabaseAvailable: boolean };

export async function loader({ request }: LoaderFunctionArgs) {
  const headers = new Headers();
  const supabase = getSupabaseServerClient(request, headers);

  if (!supabase) {
    return data<LoaderData>({ supabaseAvailable: false }, { headers });
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (session) {
    throw redirect("/", { headers });
  }

  return data<LoaderData>({ supabaseAvailable: true }, { headers });
}

export default function Acceso() {
  const { supabaseAvailable } = useLoaderData<LoaderData>();
  return <AuthPage supabaseAvailable={supabaseAvailable} />;
}
