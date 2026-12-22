import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/session-cookie";

const PUBLIC_PATHS = ["/login", "/api/login", "/api/health"];

function isPublic(pathname: string): boolean {
  return (
    PUBLIC_PATHS.includes(pathname) ||
    pathname.startsWith("/api/auth/") ||
    pathname === "/api/auth" ||
    /\.[a-zA-Z0-9]+$/.test(pathname)
  );
}

function hasSessionCookie(request: NextRequest): boolean {
  const prefix = `${SESSION_COOKIE_NAME}=`;
  const securePrefix = `__Secure-${prefix}`;
  return (
    request.headers
      .get("cookie")
      ?.split(";")
      .some((part) => {
        const trimmed = part.trim();
        return trimmed.startsWith(prefix) || trimmed.startsWith(securePrefix);
      }) ?? false
  );
}

/**
 * Comprueba únicamente la presencia de la cookie de sesión antes de renderizar.
 * La validación real (firma, expiración, estado ACTIVE y permisos) se hace en
 * servidor con requireSession()/requirePermission().
 */
export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  if (isPublic(pathname) || hasSessionCookie(request)) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: "Inicie sesión para continuar." },
      { status: 401 },
    );
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
