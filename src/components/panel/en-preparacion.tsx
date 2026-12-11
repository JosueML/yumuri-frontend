import { EncabezadoPagina } from "../ui/encabezado";
import { EstadoVacio } from "../ui/estado-vacio";
import { IconoHoja } from "../ui/iconos";
import { Tarjeta } from "../ui/tarjeta";

/** Marcador de una sección que llega en una fase posterior. */
export function EnPreparacion({ titulo, fase }: { titulo: string; fase: number }) {
  return (
    <>
      <EncabezadoPagina titulo={titulo} />
      <Tarjeta>
        <EstadoVacio
          icono={<IconoHoja />}
          titulo="Sección en preparación"
          descripcion={`Esta pantalla se incorpora en la fase ${fase} del frontend.`}
        />
      </Tarjeta>
    </>
  );
}
