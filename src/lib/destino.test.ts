import { describe, expect, it } from "vitest";
import { destinoSeguro } from "./destino";

describe("destinoSeguro", () => {
  it.each([
    ["/reservas/3?x=1", "/reservas/3?x=1"],
    ["https://malo.test", "/"],
    ["//malo.test", "/"],
    ["/\\malo.test", "/"],
    ["/login", "/"],
    [null, "/"],
  ])("%s → %s", (valor, esperado) => {
    expect(destinoSeguro(valor)).toBe(esperado);
  });
});
