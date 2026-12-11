import { describe, expect, it } from "vitest";
import type { DisponibilidadPublica } from "../api/tipos";
import {
  bloqueaSolicitud,
  estadoCaptcha,
  interpretarDisponibilidad,
  listarDias,
  semanasCalendarioPublico,
} from "./disponibilidad";

const base: DisponibilidadPublica = {
  fechaInicio: "2027-03-10",
  fechaFin: "2027-03-13",
  disponible: true,
  diasOcupados: [],
  regla: "permitir",
  descripcionRegla: "Se aceptan solicitudes aunque haya coincidencias.",
};

describe("listarDias", () => {
  it("une las fechas y resume las que sobran", () => {
    expect(listarDias([])).toBe("");
    expect(listarDias(["2027-03-10"])).toMatch(/^10 mar/);
    expect(listarDias(["2027-03-10", "2027-03-11"])).toMatch(/^10 mar.* y 11 mar/);
    expect(listarDias(["2027-03-10", "2027-03-11", "2027-03-12"], 2)).toMatch(/y 1 día más$/);
  });
});

describe("bloqueaSolicitud", () => {
  it("depende de la regla del campamento", () => {
    expect(bloqueaSolicitud("permitir", true, true)).toBe(false);
    expect(bloqueaSolicitud("bloquear_aprobadas", true, false)).toBe(true);
    expect(bloqueaSolicitud("bloquear_aprobadas", false, true)).toBe(false);
    expect(bloqueaSolicitud("bloquear_todas", false, true)).toBe(true);
    expect(bloqueaSolicitud("bloquear_todas", false, false)).toBe(false);
  });
});

describe("interpretarDisponibilidad", () => {
  it("fechas libres", () => {
    expect(interpretarDisponibilidad(base)).toMatchObject({ tono: "libre", titulo: "Las fechas están libres" });
  });

  it("con la regla «permitir» los días ocupados son solo un aviso", () => {
    const r = interpretarDisponibilidad({ ...base, diasOcupados: ["2027-03-11"] });
    expect(r.tono).toBe("aviso");
    expect(r.detalle).toContain("Puedes enviar la solicitud igualmente");
  });

  it("con reglas de bloqueo avisa de que no se puede solicitar", () => {
    const r = interpretarDisponibilidad({
      ...base,
      disponible: false,
      regla: "bloquear_todas",
      diasOcupados: [],
      diasConSolicitudes: ["2027-03-12"],
      descripcionRegla: "No se aceptan solicitudes en días con otras solicitudes.",
    });
    expect(r).toMatchObject({ tono: "bloqueado", titulo: "Estas fechas no se pueden solicitar" });
    expect(r.detalle).toContain("Con otra solicitud pendiente");
  });
});

describe("semanasCalendarioPublico", () => {
  it("empieza en lunes, rellena huecos y marca cada día", () => {
    // Marzo de 2027 empieza en lunes y tiene 31 días.
    const semanas = semanasCalendarioPublico(
      { mes: "2027-03", diasOcupados: ["2027-03-10"], diasConSolicitudes: ["2027-03-11"] },
      "2027-03-05",
    );
    expect(semanas).toHaveLength(5);
    expect(semanas[0][0]).toMatchObject({ dia: "2027-03-01", numero: 1, estado: "pasado" });
    expect(semanas.flat().find((d) => d?.dia === "2027-03-05")?.estado).toBe("libre");
    expect(semanas.flat().find((d) => d?.dia === "2027-03-10")?.estado).toBe("ocupado");
    expect(semanas.flat().find((d) => d?.dia === "2027-03-11")?.estado).toBe("solicitado");
    expect(semanas[4].filter((d) => d === null)).toHaveLength(4);
  });

  it("deja huecos antes del día 1 si no es lunes", () => {
    // Abril de 2027 empieza en jueves.
    const semanas = semanasCalendarioPublico({ mes: "2027-04", diasOcupados: [] }, "2027-01-01");
    expect(semanas[0].slice(0, 3)).toEqual([null, null, null]);
    expect(semanas[0][3]).toMatchObject({ numero: 1, estado: "libre" });
  });
});

describe("estadoCaptcha", () => {
  it("sin CAPTCHA activo no hace nada", () => {
    expect(estadoCaptcha({ activo: false, proveedor: null })).toEqual({ tipo: "inactivo" });
  });

  it("muestra el widget si el proveedor está soportado y hay clave pública", () => {
    expect(estadoCaptcha({ activo: true, proveedor: "turnstile", clavePublica: "0xABC" })).toEqual({
      tipo: "widget",
      proveedor: "turnstile",
      clave: "0xABC",
    });
  });

  it("bloquea el envío si falta la clave o el proveedor no está soportado", () => {
    expect(estadoCaptcha({ activo: true, proveedor: "turnstile" })).toMatchObject({ tipo: "no-disponible" });
    expect(estadoCaptcha({ activo: true, proveedor: "otro", clavePublica: "x" })).toMatchObject({ tipo: "no-disponible" });
  });
});
