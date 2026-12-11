import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ReservaAfectada } from "@/lib/api/tipos";
import type { Resultado } from "@/lib/resultado";
import { AVISO_LISTA_CAMBIADA, useGuardadoConPrecio, type OperacionGuardado } from "./use-guardado-con-precio";

function afectada(id: number): ReservaAfectada {
  return {
    reservacionId: id,
    nombreIglesia: `Iglesia ${id}`,
    fechaInicio: "2027-01-10",
    fechaFin: "2027-01-12",
    estado: "A",
    preciosEnReserva: [3],
    precioNuevo: 4,
  };
}

const ok = <T,>(datos: T): Resultado<T> => ({ ok: true, datos });
const error = (status: number, cuerpo: Extract<Resultado, { ok: false }>["cuerpo"] = null): Resultado<never> => ({
  ok: false,
  status,
  mensaje: `Error ${status}`,
  mensajes: [`Error ${status}`],
  cuerpo,
});

function operacion(extra: Partial<OperacionGuardado<{ id: number }>> = {}) {
  return {
    cambioPrecio: { anterior: 3, nuevo: 4 },
    consultarAfectadas: vi.fn(async () => ok<ReservaAfectada[]>([])),
    guardar: vi.fn(async () => ok({ id: 1 })),
    alGuardar: vi.fn(),
    ...extra,
  };
}

describe("useGuardadoConPrecio", () => {
  it("sin cambio de precio guarda directamente", async () => {
    const { result } = renderHook(() => useGuardadoConPrecio<{ id: number }>());
    const op = operacion({ cambioPrecio: undefined });
    act(() => result.current.guardar(op));
    await waitFor(() => expect(op.alGuardar).toHaveBeenCalledWith({ id: 1 }));
    expect(op.consultarAfectadas).not.toHaveBeenCalled();
    expect(op.guardar).toHaveBeenCalledWith({});
  });

  it("si el precio cambia pero no hay reservas afectadas, guarda sin decisiones", async () => {
    const { result } = renderHook(() => useGuardadoConPrecio<{ id: number }>());
    const op = operacion();
    act(() => result.current.guardar(op));
    await waitFor(() => expect(op.alGuardar).toHaveBeenCalled());
    expect(op.consultarAfectadas).toHaveBeenCalledWith(4);
    expect(op.guardar).toHaveBeenCalledWith({});
  });

  it("con reservas afectadas abre el diálogo y guarda con las decisiones", async () => {
    const { result } = renderHook(() => useGuardadoConPrecio<{ id: number }>());
    const op = operacion({ consultarAfectadas: vi.fn(async () => ok([afectada(7)])) });
    act(() => result.current.guardar(op));
    await waitFor(() => expect(result.current.dialogo?.afectadas).toHaveLength(1));
    expect(op.guardar).not.toHaveBeenCalled();
    expect(result.current.dialogo).toMatchObject({ precioAnterior: 3, precioNuevo: 4 });

    const decision = { decisionesPrecio: [{ reservacionId: 7, precio: "nuevo" as const }] };
    act(() => result.current.confirmar(decision, { 7: "nuevo" }));
    await waitFor(() => expect(op.alGuardar).toHaveBeenCalled());
    expect(op.guardar).toHaveBeenCalledWith(decision);
    expect(result.current.dialogo).toBeNull();
  });

  it("un 409 por reservas sin decisión reabre el diálogo con la lista al día y las decisiones previas", async () => {
    const { result } = renderHook(() => useGuardadoConPrecio<{ id: number }>());
    const consultar = vi
      .fn()
      .mockResolvedValueOnce(ok([afectada(7)]))
      .mockResolvedValueOnce(ok([afectada(7), afectada(9)]));
    const op = operacion({
      consultarAfectadas: consultar,
      guardar: vi.fn(async () => error(409, { reservasSinDecision: [afectada(9)] })),
    });
    act(() => result.current.guardar(op));
    await waitFor(() => expect(result.current.dialogo).not.toBeNull());
    const claveInicial = result.current.dialogo!.clave;

    act(() => result.current.confirmar({ decisionesPrecio: [{ reservacionId: 7, precio: "anterior" }] }, { 7: "anterior" }));
    await waitFor(() => expect(result.current.dialogo?.afectadas).toHaveLength(2));
    expect(result.current.dialogo).toMatchObject({ previas: { 7: "anterior" }, aviso: AVISO_LISTA_CAMBIADA });
    expect(result.current.dialogo!.clave).toBeGreaterThan(claveInicial);
    expect(op.alGuardar).not.toHaveBeenCalled();
  });

  it("otro error al guardar desde el diálogo se muestra dentro del diálogo", async () => {
    const { result } = renderHook(() => useGuardadoConPrecio<{ id: number }>());
    const op = operacion({
      consultarAfectadas: vi.fn(async () => ok([afectada(7)])),
      guardar: vi.fn(async () => error(400)),
    });
    act(() => result.current.guardar(op));
    await waitFor(() => expect(result.current.dialogo).not.toBeNull());
    act(() => result.current.confirmar({ decisionesPrecio: [{ reservacionId: 7, precio: "nuevo" }] }, { 7: "nuevo" }));
    await waitFor(() => expect(result.current.dialogo?.errores).toEqual(["Error 400"]));
    expect(result.current.fallo).toBeNull();
  });

  it("si falla la consulta de afectadas no guarda y muestra el error", async () => {
    const { result } = renderHook(() => useGuardadoConPrecio<{ id: number }>());
    const op = operacion({ consultarAfectadas: vi.fn(async () => error(0)) });
    act(() => result.current.guardar(op));
    await waitFor(() => expect(result.current.fallo?.status).toBe(0));
    expect(op.guardar).not.toHaveBeenCalled();
  });
});
