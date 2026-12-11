import { describe, expect, it } from "vitest";
import { crearApiError, mensajesDeError } from "./errores";

describe("mensajesDeError", () => {
  it("usa el message de texto de la API", () => {
    expect(mensajesDeError(400, { message: "No se pueden reservar fechas pasadas" })).toEqual([
      "No se pueden reservar fechas pasadas",
    ]);
  });

  it("devuelve cada mensaje de una lista de validación", () => {
    expect(
      mensajesDeError(400, {
        message: ["nombreIglesia should not be empty", "", "cantPersonas must not be less than 80"],
      }),
    ).toEqual(["nombreIglesia should not be empty", "cantPersonas must not be less than 80"]);
  });

  it.each([
    [403, "No tienes permiso"],
    [429, "Demasiadas peticiones"],
    [503, "no está disponible"],
  ])("sin mensaje usa uno genérico para %i", (status, texto) => {
    expect(mensajesDeError(status, null)[0]).toContain(texto);
  });

  it("crearApiError guarda el cuerpo solo si es un objeto", () => {
    expect(crearApiError(500, "texto").cuerpo).toBeNull();
    expect(crearApiError(409, { message: "x" }).cuerpo).toEqual({ message: "x" });
  });
});
