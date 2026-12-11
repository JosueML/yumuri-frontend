import "server-only";
import { revalidatePath } from "next/cache";
import { ejecutar } from "../acciones";
import type { ClienteApi } from "../api/cliente";
import type { CamposDecisionPrecio } from "../api/endpoints";
import type { ReservaAfectada } from "../api/tipos";
import { PERMISOS } from "../permisos";
import type { Resultado } from "../resultado";
import { exigirRol } from "../sesion";

/** Lo que comparten las APIs de comidas y habitaciones. */
interface ApiCatalogo<T, D> {
  obtener: (c: ClienteApi, id: number) => Promise<T>;
  crear: (c: ClienteApi, datos: D) => Promise<T>;
  actualizar: (c: ClienteApi, id: number, datos: Partial<D> & CamposDecisionPrecio) => Promise<T>;
  eliminar: (c: ClienteApi, id: number) => Promise<{ deleted: boolean }>;
  reservasAfectadas: (c: ClienteApi, id: number, precio: number) => Promise<ReservaAfectada[]>;
}

interface Config<T, D, V> {
  api: ApiCatalogo<T, D>;
  ruta: "/comidas" | "/habitaciones";
  validar: (v: V) => Partial<Record<keyof V, string>>;
  datos: (v: V) => D;
  cambios: (original: T, v: V) => Partial<D>;
}

export function fallo(mensaje: string, mensajes: string[] = [mensaje]): Extract<Resultado, { ok: false }> {
  return { ok: false, status: 400, mensaje, mensajes, cuerpo: null };
}

/**
 * Lógica de servidor de un catálogo: revalida los datos como la API, envía
 * solo lo que cambió y adjunta las decisiones de precio cuando el precio cambia.
 */
export function accionesCatalogo<T extends { id: number }, D extends { precioActual: number }, V>(
  config: Config<T, D, V>,
) {
  const { api, ruta } = config;

  function refrescar(id?: number) {
    revalidatePath(ruta);
    if (id) revalidatePath(`${ruta}/${id}`);
    // Los formularios de reservas ofrecen el catálogo y sus precios.
    revalidatePath("/reservas", "layout");
  }

  async function guardar(
    id: number | null,
    valores: V,
    decision: CamposDecisionPrecio = {},
  ): Promise<Resultado<T>> {
    await exigirRol(PERMISOS.gestionarCatalogo);
    const errores = Object.values(config.validar(valores)).filter((m): m is string => !!m);
    if (errores.length > 0) return fallo(errores[0], errores);

    if (!id) {
      const resultado = await ejecutar((c) => api.crear(c, config.datos(valores)));
      if (resultado.ok) refrescar(resultado.datos.id);
      return resultado;
    }

    const actual = await ejecutar((c) => api.obtener(c, id));
    if (!actual.ok) return actual;
    const cambios = config.cambios(actual.datos, valores);
    if (Object.keys(cambios).length === 0) return fallo("No hay cambios que guardar.");

    const cuerpo = cambios.precioActual !== undefined ? { ...cambios, ...decision } : cambios;
    const resultado = await ejecutar((c) => api.actualizar(c, id, cuerpo));
    if (resultado.ok) refrescar(id);
    return resultado;
  }

  async function afectadas(id: number, precio: number): Promise<Resultado<ReservaAfectada[]>> {
    await exigirRol(PERMISOS.gestionarCatalogo);
    return ejecutar((c) => api.reservasAfectadas(c, id, precio));
  }

  async function eliminar(id: number): Promise<Resultado<{ deleted: boolean }>> {
    await exigirRol(PERMISOS.gestionarCatalogo);
    const resultado = await ejecutar((c) => api.eliminar(c, id));
    if (resultado.ok) refrescar();
    return resultado;
  }

  return { guardar, afectadas, eliminar };
}
