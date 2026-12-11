import { ApiNoDisponibleError, crearApiError } from "./errores";

export type MetodoHttp = "GET" | "POST" | "PATCH" | "DELETE";

export type ValorQuery = string | number | boolean | null | undefined;

export interface OpcionesPeticion {
  body?: unknown;
  query?: Record<string, ValorQuery>;
}

export interface ConfigCliente {
  /** URL base de la API, sin barra final. */
  baseUrl: string;
  /** JWT del usuario; sin él la petición va sin `Authorization`. */
  token?: string | null;
  /** IP del cliente para reenviar en `X-Forwarded-For` (ver FORWARD_CLIENT_IP). */
  ipCliente?: string | null;
  fetch?: typeof fetch;
}

export interface ClienteApi {
  peticion<T>(
    metodo: MetodoHttp,
    ruta: string,
    opciones?: OpcionesPeticion,
  ): Promise<T>;
  get<T>(ruta: string, query?: OpcionesPeticion["query"]): Promise<T>;
  post<T>(ruta: string, body?: unknown): Promise<T>;
  patch<T>(ruta: string, body?: unknown): Promise<T>;
  delete<T>(ruta: string): Promise<T>;
}

/** Construye la URL con los parámetros de consulta, omitiendo los vacíos. */
export function construirUrl(
  baseUrl: string,
  ruta: string,
  query?: Record<string, ValorQuery>,
): string {
  const url = new URL(`${baseUrl}${ruta.startsWith("/") ? ruta : `/${ruta}`}`);
  for (const [clave, valor] of Object.entries(query ?? {})) {
    if (valor !== undefined && valor !== null && valor !== "") {
      url.searchParams.set(clave, String(valor));
    }
  }
  return url.toString();
}

async function leerCuerpo(res: Response): Promise<unknown> {
  const texto = await res.text();
  if (!texto) return null;
  try {
    return JSON.parse(texto);
  } catch {
    return texto;
  }
}

/**
 * Cliente HTTP de la API. Es independiente de Next (recibe token y fetch),
 * así se puede probar en aislamiento; `servidor.ts` lo crea con la sesión.
 */
export function crearCliente(config: ConfigCliente): ClienteApi {
  const fetchFn = config.fetch ?? fetch;

  async function peticion<T>(
    metodo: MetodoHttp,
    ruta: string,
    opciones: OpcionesPeticion = {},
  ): Promise<T> {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (config.token) headers.Authorization = `Bearer ${config.token}`;
    if (config.ipCliente) headers["X-Forwarded-For"] = config.ipCliente;
    const tieneCuerpo = opciones.body !== undefined;
    if (tieneCuerpo) headers["Content-Type"] = "application/json";

    let res: Response;
    try {
      res = await fetchFn(construirUrl(config.baseUrl, ruta, opciones.query), {
        method: metodo,
        headers,
        body: tieneCuerpo ? JSON.stringify(opciones.body) : undefined,
        cache: "no-store",
      });
    } catch (error) {
      throw new ApiNoDisponibleError(error);
    }

    const cuerpo = await leerCuerpo(res);
    if (!res.ok) throw crearApiError(res.status, cuerpo);
    return cuerpo as T;
  }

  return {
    peticion,
    get: (ruta, query) => peticion("GET", ruta, { query }),
    post: (ruta, body) => peticion("POST", ruta, { body }),
    patch: (ruta, body) => peticion("PATCH", ruta, { body }),
    delete: (ruta) => peticion("DELETE", ruta),
  };
}
