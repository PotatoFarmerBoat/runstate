import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_PATHS = ["/login", "/api/auth"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow public paths and static assets
  if (
    PUBLIC_PATHS.some((p) => pathname.startsWith(p)) ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon")
  ) {
    return NextResponse.next();
  }

  const token = await getToken({ req });

  // Not authenticated → sign in
  if (!token) {
    const signIn = new URL("/login", req.url);
    signIn.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signIn);
  }

  // Authenticated but not onboarded → onboarding wizard
  // We detect this by checking the DB via an internal API route to keep middleware lightweight
  if (pathname !== "/onboarding" && !pathname.startsWith("/api/onboarding")) {
    const checkUrl = new URL("/api/onboarding/status", req.url);
    const res = await fetch(checkUrl.toString(), {
      headers: { cookie: req.headers.get("cookie") ?? "" },
    });
    if (res.ok) {
      const { onboarded } = (await res.json()) as { onboarded: boolean };
      if (!onboarded) {
        return NextResponse.redirect(new URL("/onboarding", req.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
