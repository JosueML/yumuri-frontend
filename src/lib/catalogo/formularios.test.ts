import { describe, expect, it } from "vitest";
import type { Comida, Habitacion } from "../api/tipos";
import {
  cambiosComida,
  cambiosHabitacion,
  codigoComida,
  COMIDA_VACIA,
  datosComida,
  datosHabitacion,
  HABITACION_VACIA,
  leerPrecio,
  validarComida,
  validarHabitacion,
  valoresDesdeComida,
  valoresDesdeHabitacion,
} from "./formularios";

const comida: Comida = {
  id: 1,
  tipoMenu: "D",
  numeroItem: 2,
  nombre: "Desayuno criollo",
  descripcion: "Pan, huevo y café",
  precioActual: 3.5,
  activo: true,
  fechaCreacion: "2026-01-01T00:00:00Z",
  fechaModificacion: "2026-01-01T00:00:00Z",
};

const habitacion: Habitacion = {
  id: 4,
  nombre: "Cabaña 1",
  aireAcondicionado: false,
  capacidadMax: 20,
  descripcion: null,
  precioActual: 40,
  activo: true,
  fechaCreacion: "2026-01-01T00:00:00Z",
  fechaModificacion: "2026-01-01T00:00:00Z",
};

describe("leerPrecio", () => {
  it.each([
    ["5", 5],
    ["5.5", 5.5],
    ["5,50", 5.5],
    [" $ 12.25 ", 12.25],
    ["0", 0],
  ])("acepta %j", (texto, valor) => {
    expect(leerPrecio(texto)).toBe(valor);
  });

  it.each(["", "-1", "1.234", "abc", "1.2.3", "1e3"])("rechaza %j", (texto) => {
    expect(leerPrecio(texto)).toBeNull();
  });
});

describe("formulario de comida", () => {
  it("exige tipo, nombre y un precio válido", () => {
    expect(validarComida(COMIDA_VACIA)).toEqual({
      tipoMenu: "Elige el tipo de menú.",
      nombre: "Escribe el nombre.",
      precio: "Indica el precio.",
    });
    expect(validarComida({ ...COMIDA_VACIA, tipoMenu: "C", nombre: "Cena", precio: "2.999" }).precio).toMatch(
      /2 decimales/,
    );
    expect(validarComida(valoresDesdeComida(comida))).toEqual({});
  });

  it("convierte a los datos de la API sin descripción vacía", () => {
    expect(datosComida({ tipoMenu: "M", nombre: " Merienda ", descripcion: "  ", precio: "1,5", activo: true })).toEqual({
      tipoMenu: "M",
      nombre: "Merienda",
      precioActual: 1.5,
      activo: true,
    });
  });

  it("solo envía lo que cambió", () => {
    const v = valoresDesdeComida(comida);
    expect(cambiosComida(comida, v)).toEqual({});
    expect(cambiosComida(comida, { ...v, precio: "4" })).toEqual({ precioActual: 4 });
    expect(cambiosComida(comida, { ...v, precio: "3.50", nombre: "Desayuno criollo " })).toEqual({});
    expect(cambiosComida(comida, { ...v, descripcion: "", activo: false })).toEqual({ descripcion: "", activo: false });
  });

  it("muestra el código del ítem", () => {
    expect(codigoComida(comida)).toBe("D2");
  });
});

describe("formulario de habitación", () => {
  it("exige capacidad entera positiva", () => {
    const base = { ...HABITACION_VACIA, nombre: "Cabaña", precio: "10" };
    expect(validarHabitacion({ ...base, capacidadMax: "" }).capacidadMax).toBe("Indica la capacidad.");
    expect(validarHabitacion({ ...base, capacidadMax: "0" }).capacidadMax).toMatch(/entero/);
    expect(validarHabitacion({ ...base, capacidadMax: "2.5" }).capacidadMax).toMatch(/entero/);
    expect(validarHabitacion({ ...base, capacidadMax: "12" })).toEqual({});
  });

  it("convierte y detecta cambios", () => {
    const v = valoresDesdeHabitacion(habitacion);
    expect(datosHabitacion(v)).toEqual({
      nombre: "Cabaña 1",
      capacidadMax: 20,
      aireAcondicionado: false,
      precioActual: 40,
      activo: true,
    });
    expect(cambiosHabitacion(habitacion, v)).toEqual({});
    expect(cambiosHabitacion(habitacion, { ...v, capacidadMax: "25", aireAcondicionado: true, precio: "45.5" })).toEqual({
      capacidadMax: 25,
      aireAcondicionado: true,
      precioActual: 45.5,
    });
  });
});
