import { MarcoPanel } from "@/components/panel/marco-panel";
import { navegacionPara } from "@/lib/permisos";
import { usuarioActual } from "@/lib/sesion";
import { cerrarSesion } from "../acciones-sesion";

export default async function LayoutPanel({ children }: LayoutProps<"/">) {
  const usuario = await usuarioActual();
  return (
    <MarcoPanel
      usuario={usuario}
      navegacion={navegacionPara(usuario.rol)}
      cerrarSesion={cerrarSesion}
    >
      {children}
    </MarcoPanel>
  );
}
