import { createServerClient } from "@supabase/ssr";
import { parse, serialize } from "cookie";

const supabaseUrl = process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY;

type CookieTuple = { name: string; value: string };

export function getSupabaseServerClient(request: Request, responseHeaders: Headers) {
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll(): CookieTuple[] {
        return parseRequestCookies(request);
      },
      setAll(cookies) {
        cookies.forEach(({ name, value, options }) => {
          responseHeaders.append(
            "Set-Cookie",
            serialize(name, value, {
              path: "/",
              httpOnly: true,
              sameSite: "lax",
              ...options,
            }),
          );
        });
      },
    },
  });
}

function parseRequestCookies(request: Request): CookieTuple[] {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) {
    return [];
  }

  const parsed = parse(cookieHeader);
  return Object.entries(parsed).map(([name, value]) => ({ name, value: value ?? "" }));
}
