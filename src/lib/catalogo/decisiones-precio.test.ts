import { describe, expect, it } from "vitest";
import type { ReservaAfectada } from "../api/tipos";
import {
  aplicarATodas,
  camposDecision,
  contarDecisiones,
  decidir,
  decisionesIniciales,
  opcionComun,
  sinDecidir,
  textoPreciosEnReserva,
} from "./decisiones-precio";

function afectada(id: number, precios = [10]): ReservaAfectada {
  return {
    reservacionId: id,
    nombreIglesia: `Iglesia ${id}`,
    fechaInicio: "2027-01-10",
    fechaFin: "2027-01-12",
    estado: "A",
    preciosEnReserva: precios,
    precioNuevo: 12,
  };
}

const lista = [afectada(3), afectada(5), afectada(8)];

describe("decisiones de precio", () => {
  it("empieza sin decisiones y conserva las previas de reservas que siguen afectadas", () => {
    expect(decisionesIniciales(lista)).toEqual({});
    expect(decisionesIniciales(lista, { 3: "anterior", 99: "nuevo" })).toEqual({ 3: "anterior" });
  });

  it("aplicar a todas marca cada reserva con la misma opción", () => {
    const d = aplicarATodas(lista, "nuevo");
    expect(d).toEqual({ 3: "nuevo", 5: "nuevo", 8: "nuevo" });
    expect(opcionComun(lista, d)).toBe("nuevo");
  });

  it("la opción común desaparece si una reserva difiere o falta", () => {
    const todas = aplicarATodas(lista, "nuevo");
    expect(opcionComun(lista, decidir(todas, 5, "anterior"))).toBeNull();
    expect(opcionComun(lista, { 3: "nuevo", 5: "nuevo" })).toBeNull();
    expect(opcionComun([], {})).toBeNull();
  });

  it("cuenta lo que falta y lo decidido", () => {
    const d = { 3: "nuevo", 8: "anterior" } as const;
    expect(sinDecidir(lista, d).map((a) => a.reservacionId)).toEqual([5]);
    expect(contarDecisiones(lista, d)).toEqual({ nuevo: 1, anterior: 1 });
  });

  it("envía una decisión explícita por reserva, también al aplicar a todas", () => {
    expect(camposDecision(lista, aplicarATodas(lista, "anterior"))).toEqual({
      decisionesPrecio: [
        { reservacionId: 3, precio: "anterior" },
        { reservacionId: 5, precio: "anterior" },
        { reservacionId: 8, precio: "anterior" },
      ],
    });
    expect(camposDecision(lista, { 3: "nuevo", 5: "anterior", 8: "nuevo" }).decisionesPrecio).toHaveLength(3);
  });

  it("no construye el PATCH si falta alguna decisión", () => {
    expect(() => camposDecision(lista, { 3: "nuevo" })).toThrow(/5, 8/);
    expect(camposDecision([], {})).toEqual({});
  });

  it("describe uno o varios precios en la reserva", () => {
    expect(textoPreciosEnReserva([3])).toBe("$3.00");
    expect(textoPreciosEnReserva([3, 2.5])).toBe("$3.00 y $2.50");
    expect(textoPreciosEnReserva([1, 2, 3])).toBe("$1.00, $2.00 y $3.00");
    expect(textoPreciosEnReserva([])).toBe("—");
  });
});
