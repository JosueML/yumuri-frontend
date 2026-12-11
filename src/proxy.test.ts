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

  it("manda al login el panel sin sesión", () => {
    const r = proxy(new NextRequest("http://localhost:3001/reservas"));
    expect(r.headers.get("location")).toBe("http://localhost:3001/login?next=%2Freservas");
  });
});
