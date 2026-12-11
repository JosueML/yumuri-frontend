import { describe, expect, it, vi } from "vitest";
import { construirUrl, crearCliente } from "./cliente";
import { ApiError, ApiNoDisponibleError } from "./errores";
import { reservasApi } from "./endpoints";

function respuesta(status: number, cuerpo?: unknown) {
  return new Response(cuerpo === undefined ? null : JSON.stringify(cuerpo), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function clienteCon(fetchMock: ReturnType<typeof vi.fn>, extra = {}) {
  return crearCliente({
    baseUrl: "http://api.test",
    fetch: fetchMock as unknown as typeof fetch,
    ...extra,
  });
}

describe("construirUrl", () => {
  it("añade la barra inicial y omite parámetros vacíos", () => {
    expect(
      construirUrl("http://api.test", "historial", {
        entidad: "comida",
        entidadId: undefined,
        vacio: "",
        nulo: null,
      }),
    ).toBe("http://api.test/historial?entidad=comida");
  });

  it("codifica los valores", () => {
    expect(construirUrl("http://api.test", "/x", { precio: 20.5, q: "a b" })).toBe(
      "http://api.test/x?precio=20.5&q=a+b",
    );
  });
});

describe("crearCliente", () => {
  it("envía el token, la IP del cliente y el cuerpo JSON", async () => {
    const fetchMock = vi.fn().mockResolvedValue(respuesta(200, { id: 1 }));
    const cliente = clienteCon(fetchMock, { token: "jwt", ipCliente: "10.0.0.7" });

    await expect(cliente.post("/reservaciones", { a: 1 })).resolves.toEqual({ id: 1 });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test/reservaciones");
    expect(init.method).toBe("POST");
    expect(init.cache).toBe("no-store");
    expect(init.body).toBe(JSON.stringify({ a: 1 }));
    expect(init.headers).toMatchObject({
      Authorization: "Bearer jwt",
      "X-Forwarded-For": "10.0.0.7",
      "Content-Type": "application/json",
    });
  });

  it("sin token ni cuerpo no envía Authorization ni Content-Type", async () => {
    const fetchMock = vi.fn().mockResolvedValue(respuesta(200, []));
    await clienteCon(fetchMock).get("/comidas");
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers).not.toHaveProperty("Authorization");
    expect(init.headers).not.toHaveProperty("Content-Type");
    expect(init.body).toBeUndefined();
  });

  it("devuelve null en respuestas sin cuerpo (204)", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    await expect(clienteCon(fetchMock).patch("/auth/me/password", {})).resolves.toBeNull();
  });

  it("convierte los errores en ApiError con el mensaje de la API", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      respuesta(400, {
        statusCode: 400,
        message: "La cantidad mínima de participantes es 80",
        error: "Bad Request",
      }),
    );
    const error = await clienteCon(fetchMock).get("/x").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(400);
    expect((error as ApiError).message).toBe("La cantidad mínima de participantes es 80");
  });

  it("conserva los datos extra de un 409 de aprobación", async () => {
    const ocupante = {
      id: 4,
      nombreIglesia: "Iglesia Betel",
      fechaInicio: "2027-02-11",
      fechaFin: "2027-02-13",
      estado: "A",
    };
    const fetchMock = vi.fn().mockResolvedValue(
      respuesta(409, {
        statusCode: 409,
        message: "Las fechas ya están ocupadas por la reserva 4",
        reservasOcupantes: [ocupante],
      }),
    );
    const error = (await reservasApi
      .aprobar(clienteCon(fetchMock), 1)
      .catch((e: unknown) => e)) as ApiError;
    expect(error.status).toBe(409);
    expect(error.cuerpo?.reservasOcupantes).toEqual([ocupante]);
    expect(fetchMock.mock.calls[0][0]).toBe("http://api.test/reservaciones/1/aprobar");
  });

  it("lanza ApiNoDisponibleError si la API no responde", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
    await expect(clienteCon(fetchMock).get("/x")).rejects.toBeInstanceOf(
      ApiNoDisponibleError,
    );
  });

  it("tolera cuerpos de error que no son JSON", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response("Bad Gateway", { status: 502 }));
    const error = (await clienteCon(fetchMock).get("/x").catch((e: unknown) => e)) as ApiError;
    expect(error.status).toBe(502);
    expect(error.message).toContain("502");
  });
});
