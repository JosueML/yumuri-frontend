import { BotonEnlace } from "@/components/ui/boton";
import { EstadoVacio } from "@/components/ui/estado-vacio";
import { IconoBuscar } from "@/components/ui/iconos";
import { Tarjeta } from "@/components/ui/tarjeta";

export default function NoEncontradoPanel() {
  return (
    <Tarjeta>
      <EstadoVacio
        nivel={1}
        icono={<IconoBuscar />}
        titulo="No encontramos lo que buscas"
        descripcion="Puede que se haya eliminado o que el enlace no sea correcto."
        accion={<BotonEnlace href="/">Ir al inicio</BotonEnlace>}
      />
    </Tarjeta>
  );
}
