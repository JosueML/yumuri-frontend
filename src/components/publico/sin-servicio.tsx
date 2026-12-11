import type { ConfiguracionPublica } from "@/lib/api/tipos";
import { EstadoVacio } from "../ui/estado-vacio";
import { IconoInfo } from "../ui/iconos";
import { Tarjeta } from "../ui/tarjeta";

/** Página pública desactivada o sin conexión con la API: se ofrece el contacto directo. */
export function SinServicio({
  titulo,
  descripcion,
  campamento,
}: {
  titulo: string;
  descripcion: string;
  campamento?: ConfiguracionPublica["campamento"];
}) {
  const contacto = campamento && (campamento.telefono || campamento.email);
  return (
    <Tarjeta>
      <EstadoVacio
        nivel={1}
        icono={<IconoInfo />}
        titulo={titulo}
        descripcion={descripcion}
        accion={
          contacto ? (
            <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm">
              {campamento.telefono && (
                <a className="font-medium text-marca-800 underline" href={`tel:${campamento.telefono.replace(/\s+/g, "")}`}>
                  {campamento.telefono}
                </a>
              )}
              {campamento.email && (
                <a className="font-medium text-marca-800 underline" href={`mailto:${campamento.email}`}>
                  {campamento.email}
                </a>
              )}
            </p>
          ) : undefined
        }
      />
    </Tarjeta>
  );
}
