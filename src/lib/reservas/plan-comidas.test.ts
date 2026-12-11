import { describe, expect, it } from "vitest";
import {
  asignacionesDesdePlan,
  asignarATodosLosDias,
  claveTurno,
  comidasPorDia,
  diasDelPlan,
  planDesdeReserva,
  recortarPlan,
  turnosDelPlan,
  validarPlan,
} from "./plan-comidas";

const comidas = [
  { id: 1, tipoMenu: "D" as const, nombre: "Desayuno criollo", activo: true },
  { id: 2, tipoMenu: "C" as const, nombre: "Arroz con pollo", activo: true },
  { id: 3, tipoMenu: "M" as const, nombre: "Merienda antigua", activo: false },
];

describe("validarPlan", () => {
  const plan = {
    [claveTurno("2027-02-10", "D", 1)]: 1,
    [claveTurno("2027-02-12", "C", 3)]: 2, // el día de salida también admite comidas
  };

  it("acepta comidas entre la entrada y la salida, ambas incluidas", () => {
    expect(validarPlan(plan, "2027-02-10", "2027-02-12", comidas)).toEqual([]);
  });

  it("rechaza fechas fuera de la estancia", () => {
    const errores = validarPlan(plan, "2027-02-10", "2027-02-11", comidas);
    expect(errores).toHaveLength(1);
    expect(errores[0]).toContain("queda fuera de la estancia");
  });

  it("rechaza comidas de otro tipo, inactivas o inexistentes", () => {
    const errores = validarPlan(
      {
        [claveTurno("2027-02-10", "C", 3)]: 1,
        [claveTurno("2027-02-10", "M", 2)]: 3,
        [claveTurno("2027-02-11", "D", 1)]: 99,
      },
      "2027-02-10",
      "2027-02-12",
      comidas,
    );
    expect(errores).toEqual([
      expect.stringContaining("no es de tipo comida"),
      expect.stringContaining("está inactiva"),
      expect.stringContaining("ya no existe"),
    ]);
  });

  it("conserva una comida inactiva que la reserva ya tenía en ese turno", () => {
    const actual = { [claveTurno("2027-02-10", "M", 2)]: 3 };
    expect(validarPlan(actual, "2027-02-10", "2027-02-12", comidas, actual)).toEqual([]);
  });

  it("pide fechas válidas si hay comidas", () => {
    expect(validarPlan(plan, "", "", comidas)[0]).toContain("fechas de entrada y salida");
    expect(validarPlan({}, "", "", comidas)).toEqual([]);
  });
});

describe("transformaciones del plan", () => {
  it("convierte la reserva en plan y el plan en asignaciones ordenadas", () => {
    const plan = planDesdeReserva([
      { fecha: "2027-02-11", tipoMenu: "C", ordenDia: 3, comidaId: 2 },
      { fecha: "2027-02-10", tipoMenu: "D", ordenDia: 1, comidaId: 1 },
    ]);
    expect(asignacionesDesdePlan(plan)).toEqual([
      { fecha: "2027-02-10", tipoMenu: "D", ordenDia: 1, comidaId: 1 },
      { fecha: "2027-02-11", tipoMenu: "C", ordenDia: 3, comidaId: 2 },
    ]);
  });

  it("recorta las comidas al acortar la estancia", () => {
    const plan = { [claveTurno("2027-02-10", "D", 1)]: 1, [claveTurno("2027-02-14", "D", 1)]: 1 };
    expect(recortarPlan(plan, "2027-02-10", "2027-02-12")).toEqual({
      plan: { [claveTurno("2027-02-10", "D", 1)]: 1 },
      quitadas: 1,
    });
  });

  it("asigna y quita un turno en todos los días", () => {
    const dias = diasDelPlan("2027-02-10", "2027-02-11");
    const lleno = asignarATodosLosDias({}, dias, { tipoMenu: "D", ordenDia: 1 }, 1);
    expect(Object.keys(lleno)).toHaveLength(2);
    expect(asignarATodosLosDias(lleno, dias, { tipoMenu: "D", ordenDia: 1 }, null)).toEqual({});
  });

  it("añade a los turnos habituales los que ya use la reserva", () => {
    const turnos = turnosDelPlan({ [claveTurno("2027-02-10", "D", 6)]: 1 });
    expect(turnos.at(-1)).toMatchObject({ tipoMenu: "D", ordenDia: 6, nombre: "Desayuno (turno 6)" });
  });

  it("agrupa por día en orden de turno", () => {
    const grupos = comidasPorDia([
      { fecha: "2027-02-10", ordenDia: 3 },
      { fecha: "2027-02-10", ordenDia: 1 },
      { fecha: "2027-02-11", ordenDia: 1 },
    ]);
    expect(grupos.map((g) => [g.fecha, g.comidas.map((c) => c.ordenDia)])).toEqual([
      ["2027-02-10", [1, 3]],
      ["2027-02-11", [1]],
    ]);
  });

  it("sin fechas válidas no hay días de plan", () => {
    expect(diasDelPlan("2027-02-12", "2027-02-10")).toEqual([]);
  });
});
