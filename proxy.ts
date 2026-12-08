import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { REMEMBER_COOKIE, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/env";
import { applyRemember } from "@/lib/supabase/cookie-options";

const CLIENT_AREAS = ["/dashboard", "/applications", "/appointments", "/payments", "/notifications", "/account"];

/**
 * Runs before every page: refreshes the Supabase session cookie and sends
 * signed-out visitors away from protected areas. Fine-grained permission
 * checks happen again in each layout and in the database (RLS).
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const remember = request.cookies.get(REMEMBER_COOKIE)?.value !== "0";

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, applyRemember(options, remember)),
        );
      },
    },
  });

  // Do not put code between createServerClient and getUser().
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isClientArea = CLIENT_AREAS.some((p) => path === p || path.startsWith(`${p}/`));
  const isAdminArea = path === "/admin" || (path.startsWith("/admin/") && !path.startsWith("/admin/login"));

  if (!user && (isClientArea || isAdminArea)) {
    const url = request.nextUrl.clone();
    url.pathname = isAdminArea ? "/admin/login" : "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  response.headers.set("Cache-Control", isClientArea || isAdminArea ? "private, no-store" : response.headers.get("Cache-Control") ?? "");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
