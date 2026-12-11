import { describe, expect, it } from "vitest";
import { validarCambioPassword } from "./password";

describe("validarCambioPassword", () => {
  it("acepta un cambio válido", () => {
    expect(
      validarCambioPassword({ actual: "antigua-123", nueva: "nueva-12345", confirmacion: "nueva-12345" }),
    ).toEqual({ ok: true, actual: "antigua-123", nueva: "nueva-12345" });
  });

  it("exige entre 8 y 72 caracteres", () => {
    const corta = validarCambioPassword({ actual: "a", nueva: "corta", confirmacion: "corta" });
    expect(corta.ok).toBe(false);
    if (!corta.ok) expect(corta.errores.passwordNueva).toContain("8");
    const larga = "x".repeat(73);
    const r = validarCambioPassword({ actual: "a", nueva: larga, confirmacion: larga });
    if (!r.ok) expect(r.errores.passwordNueva).toContain("72");
  });

  it("rechaza repetir la actual y confirmaciones distintas", () => {
    const r = validarCambioPassword({ actual: "igual-1234", nueva: "igual-1234", confirmacion: "otra" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errores.passwordNueva).toBeDefined();
      expect(r.errores.confirmacion).toBe("Las contraseñas no coinciden");
    }
  });
});
