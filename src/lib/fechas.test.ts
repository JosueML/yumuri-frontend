import { describe, expect, it } from "vitest";
import { diasEntre, esDiaValido, hoy, noches, seSolapan, sumarDias, sumarMeses } from "./fechas";

describe("fechas", () => {
  it("valida días reales", () => {
    expect(esDiaValido("2027-02-28")).toBe(true);
    expect(esDiaValido("2027-02-30")).toBe(false);
    expect(esDiaValido("2027-2-3")).toBe(false);
  });

  it("suma días cruzando meses y años", () => {
    expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(sumarDias("2027-03-01", -1)).toBe("2027-02-28");
  });

  it("cuenta noches y días con comida", () => {
    expect(noches("2027-02-10", "2027-02-12")).toBe(2);
    expect(diasEntre("2027-02-10", "2027-02-12")).toEqual(["2027-02-10", "2027-02-11", "2027-02-12"]);
  });

  it("el día de salida de una reserva puede ser la entrada de otra", () => {
    expect(seSolapan("2027-02-10", "2027-02-12", "2027-02-12", "2027-02-14")).toBe(false);
    expect(seSolapan("2027-02-10", "2027-02-13", "2027-02-12", "2027-02-14")).toBe(true);
  });

  it("hoy usa la zona del campamento", () => {
    // 03:00 UTC del 11 de diciembre aún es día 10 en La Habana (UTC-5).
    expect(hoy(new Date("2026-12-11T03:00:00Z"))).toBe("2026-12-10");
  });

  it("suma meses", () => {
    expect(sumarMeses("2026-12", 1)).toBe("2027-01");
    expect(sumarMeses("2027-01", -1)).toBe("2026-12");
  });
});
