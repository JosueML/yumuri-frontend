import { describe, expect, it } from "vitest";
import { claveTurno } from "./plan-comidas";
import { VALORES_VACIOS, datosParaApi, esValida, validarReserva, type ValoresReserva } from "./formulario";

const ctx = { hoy: "2027-01-01", comidas: [{ id: 1, tipoMenu: "D" as const, nombre: "Desayuno", activo: true }] };
const validos: ValoresReserva = {
  ...VALORES_VACIOS,
  nombreIglesia: "Iglesia Vida Nueva",
  nombreContacto: "Pastor Juan",
  telefonoContacto: "+53 5555 5555",
  fechaInicio: "2027-02-10",
  fechaFin: "2027-02-12",
  cantPersonas: "80",
  habitacionesIds: [3, 3],
  plan: { [claveTurno("2027-02-10", "D", 1)]: 1 },
};

describe("validarReserva", () => {
  it("acepta una reserva válida", () => {
    expect(esValida(validarReserva(validos, ctx))).toBe(true);
  });

  it("exige textos, mínimo de 80 personas y email válido", () => {
    const r = validarReserva({ ...validos, nombreIglesia: "  ", cantPersonas: "79", emailContacto: "x@" }, ctx);
    expect(r.erroresCampo).toMatchObject({
      nombreIglesia: "Escribe el nombre de la iglesia",
      cantPersonas: "El mínimo es de 80 personas",
      emailContacto: "El email no es válido",
    });
  });

  it("usa el mínimo y el máximo de personas del contexto (configuración pública)", () => {
    const publico = { ...ctx, personasMinimas: 20, personasMaximas: 150 };
    expect(esValida(validarReserva({ ...validos, cantPersonas: "20" }, publico))).toBe(true);
    expect(validarReserva({ ...validos, cantPersonas: "19" }, publico).erroresCampo.cantPersonas).toBe("El mínimo es de 20 personas");
    expect(validarReserva({ ...validos, cantPersonas: "151" }, publico).erroresCampo.cantPersonas).toBe(
      "El máximo es de 150 personas por reserva",
    );
    expect(esValida(validarReserva({ ...validos, cantPersonas: "5000" }, { ...publico, personasMaximas: null }))).toBe(true);
  });

  it("exige salida posterior a la entrada y sin fechas pasadas", () => {
    expect(validarReserva({ ...validos, fechaFin: "2027-02-10" }, ctx).erroresCampo.fechaFin).toBe(
      "La salida debe ser posterior a la entrada",
    );
    expect(validarReserva({ ...validos, fechaInicio: "2026-12-20" }, ctx).erroresCampo.fechaInicio).toBe(
      "No se pueden reservar fechas pasadas",
    );
  });

  it("al editar admite una entrada pasada si no cambia", () => {
    const r = validarReserva({ ...validos, fechaInicio: "2026-12-20", plan: {} }, { ...ctx, fechaInicioOriginal: "2026-12-20" });
    expect(r.erroresCampo.fechaInicio).toBeUndefined();
  });

  it("detecta comidas fuera de la estancia", () => {
    const r = validarReserva({ ...validos, plan: { [claveTurno("2027-02-13", "D", 1)]: 1 } }, ctx);
    expect(r.erroresPlan[0]).toContain("queda fuera de la estancia");
  });
});

describe("datosParaApi", () => {
  it("al crear omite los opcionales vacíos y quita habitaciones repetidas", () => {
    const datos = datosParaApi(validos, false);
    expect(datos).toMatchObject({ cantPersonas: 80, habitacionesIds: [3], emailContacto: undefined });
    expect(datos.comidasAsignadas).toEqual([{ fecha: "2027-02-10", tipoMenu: "D", ordenDia: 1, comidaId: 1 }]);
  });

  it("al editar envía null para borrar email y observaciones", () => {
    expect(datosParaApi(validos, true)).toMatchObject({ emailContacto: null, observaciones: null });
  });
});
