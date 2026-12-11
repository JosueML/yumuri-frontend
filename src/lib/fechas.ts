/**
 * Utilidades de días de calendario ('YYYY-MM-DD'). Se calculan en UTC para
 * no depender de la zona horaria del navegador ni del servidor.
 */
import { ZONA_CAMPAMENTO } from "./formato";

export const RE_DIA = /^\d{4}-\d{2}-\d{2}$/;

export function esDiaValido(valor: string): boolean {
  if (!RE_DIA.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

/** Hoy en la zona horaria del campamento (la API decide «hoy» con la suya). */
export function hoy(ahora: Date = new Date()): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA_CAMPAMENTO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(ahora);
  const v = (t: string) => partes.find((p) => p.type === t)?.value ?? "";
  return `${v("year")}-${v("month")}-${v("day")}`;
}

export function sumarDias(dia: string, n: number): string {
  const fecha = new Date(`${dia}T00:00:00Z`);
  fecha.setUTCDate(fecha.getUTCDate() + n);
  return fecha.toISOString().slice(0, 10);
}

/** Noches de una estancia [inicio, fin). */
export function noches(inicio: string, fin: string): number {
  const ms = Date.parse(`${fin}T00:00:00Z`) - Date.parse(`${inicio}T00:00:00Z`);
  return Math.max(0, Math.round(ms / 86_400_000));
}

/** Días de inicio a fin, ambos incluidos (los días en que se puede servir comida). */
export function diasEntre(inicio: string, fin: string): string[] {
  const dias: string[] = [];
  for (let d = inicio; d <= fin; d = sumarDias(d, 1)) dias.push(d);
  return dias;
}

/** Si dos estancias semiabiertas [a, b) y [c, d) se cruzan. */
export function seSolapan(inicioA: string, finA: string, inicioB: string, finB: string) {
  return inicioA < finB && inicioB < finA;
}

/** 'YYYY-MM' del día dado. */
export function mesDe(dia: string): string {
  return dia.slice(0, 7);
}

export function esMesValido(valor: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(valor);
}

export function sumarMeses(mes: string, n: number): string {
  const [a, m] = mes.split("-").map(Number);
  const fecha = new Date(Date.UTC(a, m - 1 + n, 1));
  return fecha.toISOString().slice(0, 7);
}
