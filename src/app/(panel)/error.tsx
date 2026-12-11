"use client";

import { useEffect } from "react";
import { Boton, BotonEnlace } from "@/components/ui/boton";
import { EstadoVacio } from "@/components/ui/estado-vacio";
import { IconoAlerta } from "@/components/ui/iconos";
import { Tarjeta } from "@/components/ui/tarjeta";

export default function ErrorPanel({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Tarjeta>
      <EstadoVacio
        nivel={1}
        icono={<IconoAlerta />}
        titulo="No se pudo cargar esta página"
        descripcion={
          <>
            Puede que la API no esté disponible o haya tenido un error inesperado.
            Inténtalo de nuevo en unos segundos.
            {error.digest && (
              <span className="mt-2 block font-mono text-xs text-stone-400">
                Código: {error.digest}
              </span>
            )}
          </>
        }
        accion={
          <div className="flex flex-wrap justify-center gap-2">
            <Boton onClick={reset}>Reintentar</Boton>
            <BotonEnlace href="/" variante="secundario">
              Ir al inicio
            </BotonEnlace>
          </div>
        }
      />
    </Tarjeta>
  );
}
