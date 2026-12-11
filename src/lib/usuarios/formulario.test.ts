import { describe, expect, it } from "vitest";
import type { Usuario } from "../api/tipos";
import { cambiosUsuario, datosUsuario, USUARIO_VACIO, validarUsuario, valoresDesdeUsuario } from "./formulario";

const usuario: Usuario = { id: 3, email: "ana@yumuri.cu", nombre: "Ana", rol: "staff" };

describe("formulario de usuario", () => {
  it("al crear exige email válido, rol y contraseña confirmada", () => {
    expect(validarUsuario(USUARIO_VACIO, false)).toEqual({
      email: "Escribe el email.",
      rol: "Elige el rol.",
      password: "Escribe una contraseña.",
    });
    const base = { ...USUARIO_VACIO, email: "no-es-email", rol: "viewer" as const, password: "corta" };
    expect(validarUsuario(base, false)).toEqual({
      email: "Escribe un email válido.",
      password: "Debe tener al menos 8 caracteres.",
    });
    expect(
      validarUsuario({ ...base, email: "x@y.cu", password: "segura-123", confirmacion: "otra-cosa" }, false),
    ).toEqual({ confirmacion: "Las contraseñas no coinciden." });
    expect(validarUsuario({ ...base, email: "x@y.cu", password: "segura-123", confirmacion: "segura-123" }, false)).toEqual({});
  });

  it("al editar la contraseña es opcional, pero si se escribe se valida", () => {
    const v = valoresDesdeUsuario(usuario);
    expect(validarUsuario(v, true)).toEqual({});
    expect(validarUsuario({ ...v, password: "x".repeat(73), confirmacion: "x".repeat(73) }, true).password).toMatch(/72/);
  });

  it("normaliza el email y omite el nombre vacío al crear", () => {
    expect(
      datosUsuario({ email: "  Ana@Yumuri.CU ", nombre: " ", rol: "admin", password: "segura-123", confirmacion: "segura-123" }),
    ).toEqual({ email: "ana@yumuri.cu", password: "segura-123", rol: "admin" });
  });

  it("solo envía lo que cambió y nunca un nombre vacío", () => {
    const v = valoresDesdeUsuario(usuario);
    expect(cambiosUsuario(usuario, v)).toEqual({});
    expect(cambiosUsuario(usuario, { ...v, email: "ANA@yumuri.cu" })).toEqual({});
    expect(cambiosUsuario(usuario, { ...v, rol: "admin", nombre: "" })).toEqual({ rol: "admin" });
    expect(cambiosUsuario(usuario, { ...v, nombre: "Ana María", password: "nueva-clave" })).toEqual({
      nombre: "Ana María",
      password: "nueva-clave",
    });
  });
});
