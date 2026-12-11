import { notFound } from "next/navigation";

/** Id numérico de un segmento dinámico; si no es válido, 404. */
export function idDeRuta(valor: string): number {
  const id = Number(valor);
  if (!Number.isInteger(id) || id < 1) notFound();
  return id;
}
