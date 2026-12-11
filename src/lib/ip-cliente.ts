/**
 * IP del cliente a partir de las cabeceras de la petición que recibe Next.
 * Se toma la última entrada de X-Forwarded-For: la añade el proxy de confianza
 * más cercano (o el propio Next si no hay proxy); las anteriores las puede
 * escribir el cliente.
 */
export function ipDesdeCabeceras(cabeceras: {
  get(nombre: string): string | null;
}): string | null {
  const reenviada = cabeceras.get("x-forwarded-for");
  if (reenviada) {
    const partes = reenviada
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    const ultima = partes.at(-1);
    if (ultima) return ultima;
  }
  return cabeceras.get("x-real-ip")?.trim() || null;
}
