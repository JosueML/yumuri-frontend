import type { EstadoReserva, Reserva } from "../api/tipos";
import { esDiaValido } from "../fechas";
import { ESTADOS } from "./estados";

export interface FiltrosReservas {
  estados: EstadoReserva[];
  /** Estancias que tocan el rango [desde, hasta] (ambos incluidos). */
  desde?: string;
  hasta?: string;
  /** Texto libre: iglesia, contacto, teléfono, email o número de reserva. */
  texto?: string;
}

type Parametros = Record<string, string | string[] | undefined>;

/** Lee los filtros de los searchParams ignorando valores no válidos. */
export function leerFiltros(params: Parametros): FiltrosReservas {
  const lista = (v: string | string[] | undefined) =>
    (Array.isArray(v) ? v : v ? v.split(",") : []).map((s) => s.trim());
  const estados = lista(params.estado).filter((e): e is EstadoReserva =>
    (ESTADOS as string[]).includes(e),
  );
  const unico = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim();
  const desde = unico(params.desde);
  const hasta = unico(params.hasta);
  const texto = unico(params.q);
  return {
    estados: [...new Set(estados)],
    desde: desde && esDiaValido(desde) ? desde : undefined,
    hasta: hasta && esDiaValido(hasta) ? hasta : undefined,
    texto: texto || undefined,
  };
}

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function filtrarReservas(reservas: Reserva[], f: FiltrosReservas): Reserva[] {
  const texto = f.texto ? normalizar(f.texto.replace(/^#/, "")) : "";
  return reservas
    .filter((r) => f.estados.length === 0 || f.estados.includes(r.estado))
    // La estancia ocupa [inicio, fin]: el día de salida también cuenta para buscar.
    .filter((r) => !f.desde || r.fechaFin >= f.desde)
    .filter((r) => !f.hasta || r.fechaInicio <= f.hasta)
    .filter((r) => {
      if (!texto) return true;
      const campos = [r.nombreIglesia, r.nombreContacto, r.telefonoContacto, r.emailContacto ?? "", String(r.id)];
      return campos.some((c) => normalizar(c).includes(texto));
    })
    .sort((a, b) => a.fechaInicio.localeCompare(b.fechaInicio) || a.id - b.id);
}

export function hayFiltros(f: FiltrosReservas): boolean {
  return f.estados.length > 0 || !!f.desde || !!f.hasta || !!f.texto;
}

export function contarPorEstado(reservas: Reserva[]): Record<EstadoReserva, number> {
  const cuenta = { P: 0, A: 0, R: 0, C: 0, F: 0 };
  for (const r of reservas) cuenta[r.estado] += 1;
  return cuenta;
}
