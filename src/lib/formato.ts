/**
 * Formato de fechas e importes para la interfaz. Las fechas de estancia
 * ('YYYY-MM-DD') se tratan como días de calendario, sin zona horaria.
 */

export const ZONA_CAMPAMENTO = "America/Havana";

const moneda = new Intl.NumberFormat("es-US", {
  style: "currency",
  currency: "USD",
});

export function formatearDinero(valor: number): string {
  return moneda.format(valor);
}

function diaUtc(fecha: string): Date {
  return new Date(`${fecha.slice(0, 10)}T00:00:00Z`);
}

const fechaCorta = new Intl.DateTimeFormat("es", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const fechaLarga = new Intl.DateTimeFormat("es", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const fechaDiaSemana = new Intl.DateTimeFormat("es", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const fechaHora = new Intl.DateTimeFormat("es", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: ZONA_CAMPAMENTO,
});

/** '2027-02-10' → '10 feb 2027' */
export function formatearFecha(fecha: string): string {
  return fechaCorta.format(diaUtc(fecha));
}

/** '2027-02-10' → 'miércoles, 10 de febrero de 2027' */
export function formatearFechaLarga(fecha: string): string {
  return fechaLarga.format(diaUtc(fecha));
}

/** '2027-02-10' → 'mié, 10 feb' */
export function formatearDiaSemana(fecha: string): string {
  return fechaDiaSemana.format(diaUtc(fecha));
}

/** Instante ISO → '15 ene 2027, 14:02' en la hora del campamento. */
export function formatearFechaHora(instante: string): string {
  return fechaHora.format(new Date(instante));
}

export function plural(n: number, singular: string, pluralTexto = `${singular}s`) {
  return `${n} ${n === 1 ? singular : pluralTexto}`;
}
