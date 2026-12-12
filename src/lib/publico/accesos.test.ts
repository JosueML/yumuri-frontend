import { describe, expect, it } from "vitest";
import type { ConfiguracionPublica } from "../api/tipos";
import { accesosPublicos } from "./accesos";

const config = (cambios: Partial<ConfiguracionPublica> = {}): ConfiguracionPublica => ({
  campamento: { nombre: "Campamento", direccion: null, telefono: null, email: null },
  personasMinimas: 10,
  capacidadMaximaTotal: null,
  solicitudPublicaHabilitada: true,
  disponibilidadPublica: true,
  preciosPublicos: false,
  coincidencias: { modo: "permitir", descripcion: "" },
  captcha: { activo: false, proveedor: null, clavePublica: null },
  maxDiasConsulta: 365,
  ...cambios,
});

describe("accesosPublicos", () => {
  it("ofrece la solicitud y la disponibilidad si ambas están activas", () => {
    expect(accesosPublicos(config()).map((a) => a.href)).toEqual(["/solicitar", "/disponibilidad"]);
  });

  it("omite lo que el campamento tiene desactivado", () => {
    expect(accesosPublicos(config({ solicitudPublicaHabilitada: false })).map((a) => a.href)).toEqual(["/disponibilidad"]);
    expect(accesosPublicos(config({ disponibilidadPublica: false })).map((a) => a.href)).toEqual(["/solicitar"]);
    expect(accesosPublicos(config({ solicitudPublicaHabilitada: false, disponibilidadPublica: false }))).toEqual([]);
  });

  it("no ofrece nada si la API no respondió", () => {
    expect(accesosPublicos(null)).toEqual([]);
  });
});
