import { describe, expect, it } from "vitest";
import { ipDesdeCabeceras } from "./ip-cliente";

const cab = (valores: Record<string, string>) => new Headers(valores);

describe("ipDesdeCabeceras", () => {
  it("toma la última entrada de X-Forwarded-For", () => {
    expect(ipDesdeCabeceras(cab({ "x-forwarded-for": "1.1.1.1, 10.0.0.2" }))).toBe("10.0.0.2");
  });

  it("usa X-Real-IP si no hay X-Forwarded-For", () => {
    expect(ipDesdeCabeceras(cab({ "x-real-ip": "10.0.0.9" }))).toBe("10.0.0.9");
  });

  it("devuelve null sin cabeceras", () => {
    expect(ipDesdeCabeceras(cab({}))).toBeNull();
  });
});
