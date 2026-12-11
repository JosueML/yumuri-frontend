"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Resultado } from "@/lib/resultado";
import { ErroresApi } from "./alerta";
import { Boton } from "./boton";
import { Dialogo } from "./dialogo";
import { IconoPapelera } from "./iconos";

/**
 * Eliminar un elemento (catálogo, usuarios). Si la API lo impide (p. ej. está
 * en reservas abiertas o es el último admin), su mensaje se muestra tal cual.
 */
export function EliminarElemento({
  id,
  nombre,
  tipo,
  accion,
  volverA,
  descripcion,
}: {
  /** Explicación del diálogo; por defecto, la del catálogo. */
  descripcion?: React.ReactNode;
  id: number;
  nombre: string;
  /** "la comida", "la habitación", "el usuario"… */
  tipo: string;
  accion: (id: number) => Promise<Resultado<{ deleted: boolean }>>;
  volverA: string;
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [errores, setErrores] = useState<string[]>([]);
  const [enviando, iniciar] = useTransition();

  function confirmar() {
    iniciar(async () => {
      const r = await accion(id);
      if (r.ok) {
        router.push(volverA);
        router.refresh();
      } else {
        setErrores(r.mensajes);
      }
    });
  }

  return (
    <>
      <Boton variante="peligro" icono={<IconoPapelera width={16} height={16} />} onClick={() => setAbierto(true)}>
        Eliminar
      </Boton>
      <Dialogo
        abierto={abierto}
        onCerrar={() => {
          setAbierto(false);
          setErrores([]);
        }}
        bloqueado={enviando}
        ancho="sm"
        titulo={`¿Eliminar ${tipo}?`}
        descripcion={
          descripcion ?? <>
            <strong className="font-semibold text-stone-800">{nombre}</strong> dejará de ofrecerse. Las reservas
            pasadas y el historial la conservan. Si solo quieres dejar de ofrecerla por un tiempo, desactívala.
          </>
        }
        pie={
          <>
            <Boton variante="secundario" onClick={() => setAbierto(false)} disabled={enviando}>
              Cancelar
            </Boton>
            <Boton variante="peligro" cargando={enviando} onClick={confirmar}>
              Eliminar
            </Boton>
          </>
        }
      >
        {errores.length > 0 ? (
          <ErroresApi mensajes={errores} titulo="No se puede eliminar" />
        ) : (
          <p className="text-sm text-stone-600">Esta acción no se puede deshacer desde la aplicación.</p>
        )}
      </Dialogo>
    </>
  );
}
