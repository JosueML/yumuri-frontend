import { NextResponse, type NextRequest } from "next/server";

/**
 * Comprobación optimista de la sesión antes de renderizar: sin cookie, al
 * login (recordando a dónde se quería ir). La validación real la hacen el
 * layout del panel (`GET /auth/me`) y la propia API en cada petición.
 */
const COOKIE_SESION = "yumuri_sesion";

/** Páginas públicas (solicitud y disponibilidad): no piden sesión. */
const RUTAS_PUBLICAS = ["/solicitar", "/disponibilidad"];

export function esRutaPublica(pathname: string): boolean {
  return RUTAS_PUBLICAS.some((r) => pathname === r || pathname.startsWith(`${r}/`));
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const tieneSesion = request.cookies.has(COOKIE_SESION);

  if (esRutaPublica(pathname)) return NextResponse.next();

  if (pathname === "/login") {
    return tieneSesion
      ? NextResponse.redirect(new URL("/", request.url))
      : NextResponse.next();
  }

  if (!tieneSesion) {
    const login = new URL("/login", request.url);
    if (pathname !== "/") login.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }

  return NextResponse.next();
}

export const config = {
  // Todo salvo los recursos estáticos y la ruta que limpia la sesión caducada.
  matcher: ["/((?!_next/|favicon.ico|sesion-expirada|.*\\.(?:svg|png|jpg|ico|webp)$).*)"],
};
