import type { Metadata } from "next";
import { EnPreparacion } from "@/components/panel/en-preparacion";
import { PERMISOS } from "@/lib/permisos";
import { exigirRol } from "@/lib/sesion";

export const metadata: Metadata = { title: "Calendario" };

export default async function Pagina() {
  await exigirRol(PERMISOS.verReservas);
  return <EnPreparacion titulo="Calendario" fase={2} />;
}
