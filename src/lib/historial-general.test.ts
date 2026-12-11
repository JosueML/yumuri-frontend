import { describe, expect, it } from "vitest";
import type { CambioHistorial } from "./api/tipos";
import { enlaceCambio, leerFiltrosHistorial } from "./historial";

const cambio = (extra: Partial<CambioHistorial>): CambioHistorial => ({
  id: 1,
  entidad: "reservacion",
  entidadId: 5,
  reservacionId: 5,
  accion: "actualizar",
  cambios: null,
  actorId: 1,
  actorEmail: "a@b.c",
  motivo: null,
  fecha: "2026-12-10T12:00:00Z",
  ...extra,
});

describe("filtros del historial general", () => {
  it("acepta entidades y acciones conocidas", () => {
    expect(leerFiltrosHistorial({ entidad: "comida", id: "#7", accion: "decision_precio" })).toEqual({
      entidad: "comida",
      entidadId: 7,
      accion: "decision_precio",
    });
    expect(leerFiltrosHistorial({ entidad: "tabla", id: "x", accion: "borrar" })).toEqual({
      entidad: null,
      entidadId: null,
      accion: null,
    });
  });

  it("el número solo vale junto con una entidad", () => {
    expect(leerFiltrosHistorial({ id: "7" }).entidadId).toBeNull();
    expect(leerFiltrosHistorial({ entidad: "usuario", id: "0" }).entidadId).toBeNull();
  });
});

describe("enlaceCambio", () => {
  it("lleva a la reserva, también desde sus líneas", () => {
    expect(enlaceCambio(cambio({}))).toBe("/reservas/5");
    expect(enlaceCambio(cambio({ entidad: "reserva_comida", entidadId: 40, reservacionId: 5 }))).toBe("/reservas/5");
    expect(enlaceCambio(cambio({ entidad: "reserva_habitacion", entidadId: 40, reservacionId: null }))).toBeNull();
  });

  it("enlaza catálogo y usuarios salvo si se eliminaron", () => {
    expect(enlaceCambio(cambio({ entidad: "comida", entidadId: 3, reservacionId: null }))).toBe("/comidas/3");
    expect(enlaceCambio(cambio({ entidad: "habitacion", entidadId: 2, accion: "eliminar" }))).toBeNull();
    expect(enlaceCambio(cambio({ entidad: "usuario", entidadId: 9, reservacionId: null }))).toBe("/usuarios/9");
    expect(enlaceCambio(cambio({ accion: "eliminar" }))).toBeNull();
  });
});
