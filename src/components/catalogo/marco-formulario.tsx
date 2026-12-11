"use client";

import type { FormEvent, ReactNode } from "react";
import type { Resultado } from "@/lib/resultado";
import { Alerta, ErroresApi } from "../ui/alerta";
import { Boton, BotonEnlace } from "../ui/boton";
import { DialogoDecisionesPrecio } from "./dialogo-decisiones-precio";
import type { useGuardadoConPrecio } from "./use-guardado-con-precio";

type Fallo = Extract<Resultado<unknown>, { ok: false }>;

/**
 * Estructura común de los formularios del catálogo: errores de la API,
 * aviso de guardado, botones y el diálogo de decisiones de precio.
 */
export function MarcoFormulario<T>({
  flujo,
  elemento,
  editando,
  exito,
  cancelarHref,
  onSubmit,
  children,
}: {
  flujo: ReturnType<typeof useGuardadoConPrecio<T>>;
  /** Nombre del elemento para el diálogo de precios. */
  elemento: string;
  editando: boolean;
  exito: string | null;
  cancelarHref: string;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
}) {
  const { dialogo, fallo, enviando } = flujo;
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {fallo && <ErrorGuardado fallo={fallo} />}
      {exito && !fallo && <Alerta tipo="exito">{exito}</Alerta>}

      {children}

      <div className="flex flex-col-reverse gap-2 border-t border-stone-100 pt-4 sm:flex-row sm:justify-end">
        <BotonEnlace href={cancelarHref} variante="secundario">
          {editando ? "Volver" : "Cancelar"}
        </BotonEnlace>
        <Boton type="submit" cargando={enviando && !dialogo}>
          {editando ? "Guardar cambios" : "Crear"}
        </Boton>
      </div>

      {dialogo && (
        <DialogoDecisionesPrecio
          key={dialogo.clave}
          abierto
          elemento={elemento}
          precioAnterior={dialogo.precioAnterior}
          precioNuevo={dialogo.precioNuevo}
          afectadas={dialogo.afectadas}
          decisionesPrevias={dialogo.previas}
          aviso={dialogo.aviso}
          errores={dialogo.errores}
          enviando={enviando}
          onConfirmar={flujo.confirmar}
          onCancelar={flujo.cancelar}
        />
      )}
    </form>
  );
}

function ErrorGuardado({ fallo }: { fallo: Fallo }) {
  if (fallo.status === 409) {
    return <ErroresApi mensajes={fallo.mensajes} titulo="No se pudo guardar por un conflicto" />;
  }
  return <ErroresApi mensajes={fallo.mensajes} titulo="No se pudo guardar" />;
}
