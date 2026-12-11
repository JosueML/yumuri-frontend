import type { Metadata } from "next";
import { BotonEnlace } from "@/components/ui/boton";
import { EstadoVacio } from "@/components/ui/estado-vacio";
import { IconoCandado } from "@/components/ui/iconos";
import { Tarjeta } from "@/components/ui/tarjeta";
import { NOMBRE_ROL } from "@/lib/permisos";
import { usuarioActual } from "@/lib/sesion";

export const metadata: Metadata = { title: "Acceso denegado" };

export default async function AccesoDenegado() {
  const usuario = await usuarioActual();
  return (
    <Tarjeta>
      <EstadoVacio
        nivel={1}
        icono={<IconoCandado />}
        titulo="No tienes permiso para ver esta página"
        descripcion={
          <>
            Tu rol es <strong>{NOMBRE_ROL[usuario.rol]}</strong>. Si necesitas acceso,
            pídeselo a un administrador.
          </>
        }
        accion={<BotonEnlace href="/">Ir al inicio</BotonEnlace>}
      />
    </Tarjeta>
  );
}
