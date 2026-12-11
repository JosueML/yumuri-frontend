import { describe, expect, it } from "vitest";
import { navegacionPara, puede, rutaActiva } from "./permisos";

const hrefs = (rol: Parameters<typeof navegacionPara>[0]) =>
  navegacionPara(rol).flatMap((s) => s.elementos.map((e) => e.href));

describe("permisos", () => {
  it("viewer solo consulta", () => {
    expect(puede("viewer", "verReservas")).toBe(true);
    expect(puede("viewer", "gestionarReservas")).toBe(false);
    expect(puede("viewer", "verHistorialReserva")).toBe(false);
  });

  it("staff gestiona reservas pero no catálogo ni usuarios", () => {
    expect(puede("staff", "gestionarReservas")).toBe(true);
    expect(puede("staff", "eliminarReservas")).toBe(false);
    expect(puede("staff", "gestionarCatalogo")).toBe(false);
    expect(puede("staff", "gestionarUsuarios")).toBe(false);
  });

  it("admin puede todo", () => {
    expect(puede("admin", "verAuditoria")).toBe(true);
    expect(puede("admin", "eliminarReservas")).toBe(true);
  });
});

describe("navegacionPara", () => {
  it("oculta administración y nueva reserva a viewer", () => {
    expect(hrefs("viewer")).toEqual(["/", "/reservas", "/calendario", "/comidas", "/habitaciones"]);
    expect(navegacionPara("viewer").map((s) => s.titulo)).not.toContain("Administración");
  });

  it("staff ve nueva reserva pero no administración", () => {
    expect(hrefs("staff")).toContain("/reservas/nueva");
    expect(hrefs("staff")).not.toContain("/usuarios");
  });

  it("admin ve todas las secciones", () => {
    expect(hrefs("admin")).toEqual(
      expect.arrayContaining(["/usuarios", "/historial", "/auditoria"]),
    );
  });
});

describe("rutaActiva", () => {
  it("inicio solo en la raíz", () => {
    expect(rutaActiva("/", "/")).toBe(true);
    expect(rutaActiva("/", "/reservas")).toBe(false);
  });

  it("reservas incluye el detalle pero no la nueva", () => {
    expect(rutaActiva("/reservas", "/reservas/12")).toBe(true);
    expect(rutaActiva("/reservas", "/reservas/nueva")).toBe(false);
    expect(rutaActiva("/reservas/nueva", "/reservas/nueva")).toBe(true);
  });
});
