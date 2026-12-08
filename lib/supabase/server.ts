import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { REMEMBER_COOKIE, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/env";
import { applyRemember } from "./cookie-options";

/** Supabase client acting as the signed-in user. Row Level Security applies. */
export async function createClient(rememberOverride?: boolean) {
  const cookieStore = await cookies();
  const remember = rememberOverride ?? cookieStore.get(REMEMBER_COOKIE)?.value !== "0";

  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, applyRemember(options, remember)),
          );
        } catch {
          // Called from a Server Component: cookies are refreshed by proxy.ts instead.
        }
      },
    },
  });
}
