import type { Metadata } from "next";
import { EnPreparacion } from "@/components/panel/en-preparacion";
import { PERMISOS } from "@/lib/permisos";
import { exigirRol } from "@/lib/sesion";

export const metadata: Metadata = { title: "Auditoría" };

export default async function Pagina() {
  await exigirRol(PERMISOS.verAuditoria);
  return <EnPreparacion titulo="Auditoría" fase={4} />;
}
