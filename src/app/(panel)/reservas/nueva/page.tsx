import type { Metadata } from "next";
import { EnPreparacion } from "@/components/panel/en-preparacion";
import { PERMISOS } from "@/lib/permisos";
import { exigirRol } from "@/lib/sesion";

export const metadata: Metadata = { title: "Nueva reserva" };

export default async function Pagina() {
  await exigirRol(PERMISOS.gestionarReservas);
  return <EnPreparacion titulo="Nueva reserva" fase={2} />;
}
