import { describe, expect, it } from "vitest";
import type { Reserva } from "../api/tipos";
import { accionesDisponibles } from "./estados";
import { filtrarReservas, leerFiltros } from "./filtros";
import { reservasDelMes, semanasDelMes } from "./calendario";

const reserva = (parcial: Partial<Reserva>): Reserva => ({
  id: 1,
  nombreIglesia: "Iglesia Betel",
  nombreContacto: "Ana",
  telefonoContacto: "555",
  emailContacto: null,
  fechaInicio: "2027-02-10",
  fechaFin: "2027-02-12",
  cantPersonas: 80,
  observaciones: null,
  estado: "P",
  motivoEstado: null,
  habitaciones: [],
  comidas: [],
  costos: { noches: 2, habitaciones: 0, comidas: 0, total: 0 },
  fechaCreacion: "",
  fechaModificacion: "",
  ...parcial,
});

describe("accionesDisponibles", () => {
  it("una pendiente se aprueba, rechaza, cancela y edita", () => {
    expect(accionesDisponibles(reserva({}), "staff", "2027-01-01")).toMatchObject({
      editar: true, aprobar: true, rechazar: true, cancelar: true, finalizar: false, eliminar: false,
    });
  });

  it("una aprobada se finaliza solo cuando ya empezó", () => {
    const aprobada = reserva({ estado: "A" });
    expect(accionesDisponibles(aprobada, "staff", "2027-02-09").finalizar).toBe(false);
    expect(accionesDisponibles(aprobada, "staff", "2027-02-10").finalizar).toBe(true);
  });

  it("una terminada ya no se edita ni se cancela", () => {
    const a = accionesDisponibles(reserva({ estado: "A" }), "admin", "2027-02-13");
    expect(a).toMatchObject({ editar: false, cancelar: false, finalizar: true, eliminar: true });
  });

  it("viewer no puede hacer nada", () => {
    expect(Object.values(accionesDisponibles(reserva({}), "viewer", "2027-01-01")).some(Boolean)).toBe(false);
  });
});

describe("filtros", () => {
  const lista = [
    reserva({ id: 1, estado: "P", fechaInicio: "2027-03-01", fechaFin: "2027-03-03", nombreIglesia: "Iglesia Sión" }),
    reserva({ id: 2, estado: "A", fechaInicio: "2027-02-10", fechaFin: "2027-02-12" }),
    reserva({ id: 3, estado: "R", fechaInicio: "2027-04-01", fechaFin: "2027-04-02" }),
  ];

  it("lee los filtros ignorando valores no válidos", () => {
    expect(leerFiltros({ estado: ["P", "X", "A"], desde: "2027-02-30", hasta: "2027-03-01", q: " sion " })).toEqual({
      estados: ["P", "A"], desde: undefined, hasta: "2027-03-01", texto: "sion",
    });
  });

  it("filtra por estado, fechas y texto sin acentos, ordenando por entrada", () => {
    expect(filtrarReservas(lista, { estados: ["P", "A"] }).map((r) => r.id)).toEqual([2, 1]);
    expect(filtrarReservas(lista, { estados: [], desde: "2027-02-12", hasta: "2027-03-01" }).map((r) => r.id)).toEqual([2, 1]);
    expect(filtrarReservas(lista, { estados: [], texto: "SION" }).map((r) => r.id)).toEqual([1]);
    expect(filtrarReservas(lista, { estados: [], texto: "#3" }).map((r) => r.id)).toEqual([3]);
  });
});

describe("calendario", () => {
  const lista = [
    reserva({ id: 1, estado: "A", fechaInicio: "2027-02-10", fechaFin: "2027-02-12" }),
    reserva({ id: 2, estado: "P", fechaInicio: "2027-02-11", fechaFin: "2027-02-13" }),
    reserva({ id: 3, estado: "C", fechaInicio: "2027-02-11", fechaFin: "2027-02-13" }),
  ];

  it("arma semanas de lunes a domingo que cubren el mes", () => {
    const semanas = semanasDelMes("2027-02", lista);
    expect(semanas[0][0].fecha).toBe("2027-02-01"); // febrero de 2027 empieza en lunes
    expect(semanas.flat().filter((d) => d.delMes)).toHaveLength(28);
  });

  it("ocupa las noches [inicio, fin), pone primero las aprobadas y omite canceladas", () => {
    const dias = Object.fromEntries(semanasDelMes("2027-02", lista).flat().map((d) => [d.fecha, d]));
    expect(dias["2027-02-11"].ocupacion.map((r) => r.id)).toEqual([1, 2]);
    expect(dias["2027-02-12"].ocupacion.map((r) => r.id)).toEqual([2]);
    expect(dias["2027-02-12"].salidas.map((r) => r.id)).toEqual([1]);
  });

  it("lista las reservas visibles del mes", () => {
    expect(reservasDelMes("2027-02", lista).map((r) => r.id)).toEqual([1, 2]);
    expect(reservasDelMes("2027-03", lista)).toEqual([]);
  });
});

import { cambiosLegibles, resumenLinea } from "../historial";

describe("historial", () => {
  const base = { id: 1, entidadId: 3, actorId: 1, actorEmail: "a@b.c", motivo: null, fecha: "2027-01-01T00:00:00Z" };

  it("resume en una línea el alta de una comida de la reserva", () => {
    expect(
      resumenLinea({
        ...base,
        entidad: "reserva_comida",
        accion: "crear",
        cambios: { nombre: { antes: null, despues: "Desayuno" }, fecha: { antes: null, despues: "2027-02-10" }, precioPersona: { antes: null, despues: 3.25 } },
      }),
    ).toBe("Desayuno · 2027-02-10 · 3.25 por persona");
  });

  it("muestra los cambios con nombres legibles y estados traducidos", () => {
    expect(
      cambiosLegibles({ ...base, entidad: "reservacion", accion: "actualizar", cambios: { estado: { antes: "P", despues: "A" } } }),
    ).toEqual([{ campo: "Estado", antes: "Pendiente", despues: "Aprobada" }]);
    expect(resumenLinea({ ...base, entidad: "reservacion", accion: "crear", cambios: {} })).toBeNull();
  });
});
