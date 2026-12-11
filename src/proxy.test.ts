import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { esRutaPublica, proxy } from "./proxy";

describe("esRutaPublica", () => {
  it("reconoce las páginas públicas y sus subrutas", () => {
    expect(esRutaPublica("/solicitar")).toBe(true);
    expect(esRutaPublica("/disponibilidad")).toBe(true);
    expect(esRutaPublica("/disponibilidad/2027")).toBe(true);
  });

  it("no confunde rutas con el mismo prefijo ni las del panel", () => {
    expect(esRutaPublica("/solicitarlo")).toBe(false);
    expect(esRutaPublica("/reservas")).toBe(false);
    expect(esRutaPublica("/")).toBe(false);
  });
});

describe("proxy", () => {
  it("deja pasar las páginas públicas sin sesión", () => {
    const r = proxy(new NextRequest("http://localhost:3001/solicitar?entrada=2027-01-01"));
    expect(r.headers.get("location")).toBeNull();
  });

  it("deja pasar la disponibilidad pública sin sesión", () => {
    const r = proxy(new NextRequest("http://localhost:3001/disponibilidad?entrada=2027-01-01&salida=2027-01-03"));
    expect(r.headers.get("location")).toBeNull();
  });

  it("manda la raíz sin sesión al login (que enlaza a las páginas públicas)", () => {
    const r = proxy(new NextRequest("http://localhost:3001/"));
    expect(r.headers.get("location")).toBe("http://localhost:3001/login");
  });

  it("con sesión, la raíz sigue siendo el panel", () => {
    const req = new NextRequest("http://localhost:3001/");
    req.cookies.set("yumuri_sesion", "token");
    expect(proxy(req).headers.get("location")).toBeNull();
  });

  it("manda al login el panel sin sesión", () => {
    const r = proxy(new NextRequest("http://localhost:3001/reservas"));
    expect(r.headers.get("location")).toBe("http://localhost:3001/login?next=%2Freservas");
  });
});
