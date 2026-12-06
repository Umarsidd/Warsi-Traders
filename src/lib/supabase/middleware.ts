import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

function applyNoCacheHeaders(response: NextResponse): NextResponse {
  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, private"
  );
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}

export async function updateSession(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey || url.includes("your-project-id")) {
    return applyNoCacheHeaders(NextResponse.next({ request }));
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: { name: string; value: string; options: CookieOptions }[]
      ) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isServerAction =
    request.method === "POST" && request.headers.has("next-action");
  const isPublicRoute =
    pathname.startsWith("/login") ||
    pathname.startsWith("/auth/callback") ||
    pathname.startsWith("/manifest.json") ||
    pathname.startsWith("/icons/");

  // Never intercept Next.js Server Action POSTs with a 307 redirect,
  // or fetchServerAction will receive HTML from the target route and fail.
  if (isServerAction) {
    return applyNoCacheHeaders(supabaseResponse);
  }

  if (!user && !isPublicRoute) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    return applyNoCacheHeaders(NextResponse.redirect(loginUrl));
  }

  if (user) {
    const mustChangePassword =
      user.user_metadata?.must_change_password === true;

    if (
      mustChangePassword &&
      !pathname.startsWith("/change-password") &&
      !pathname.startsWith("/auth/callback")
    ) {
      const changeUrl = request.nextUrl.clone();
      changeUrl.pathname = "/change-password";
      return applyNoCacheHeaders(NextResponse.redirect(changeUrl));
    }

    if (!mustChangePassword && pathname === "/login") {
      const dashboardUrl = request.nextUrl.clone();
      dashboardUrl.pathname = "/dashboard";
      return applyNoCacheHeaders(NextResponse.redirect(dashboardUrl));
    }
  }

  if (!isPublicRoute) {
    applyNoCacheHeaders(supabaseResponse);
  }

  return supabaseResponse;
}
