import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESION } from "@/lib/sesion";

/**
 * La API respondió 401 mientras se renderizaba una página. Los Server
 * Components no pueden borrar cookies, así que se redirige aquí para hacerlo.
 */
export function GET(request: NextRequest) {
  const respuesta = NextResponse.redirect(
    new URL("/login?motivo=expirada", request.url),
  );
  respuesta.cookies.delete(COOKIE_SESION);
  return respuesta;
}
