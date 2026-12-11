"use client";

import { useRef, useState, useTransition } from "react";
import type { CamposDecisionPrecio } from "@/lib/api/endpoints";
import type { ReservaAfectada } from "@/lib/api/tipos";
import type { Decisiones } from "@/lib/catalogo/decisiones-precio";
import type { Resultado } from "@/lib/resultado";

type Fallo = Extract<Resultado<unknown>, { ok: false }>;

export interface OperacionGuardado<T> {
  /** Solo si se edita y el precio cambia. */
  cambioPrecio?: { anterior: number; nuevo: number };
  consultarAfectadas: (precio: number) => Promise<Resultado<ReservaAfectada[]>>;
  guardar: (decision: CamposDecisionPrecio) => Promise<Resultado<T>>;
  alGuardar: (datos: T) => void;
}

export interface EstadoDialogoPrecio {
  /** Cambia en cada apertura para volver a montar el diálogo. */
  clave: number;
  afectadas: ReservaAfectada[];
  precioAnterior: number;
  precioNuevo: number;
  previas?: Decisiones;
  aviso?: string;
  errores: string[];
}

export const AVISO_LISTA_CAMBIADA =
  "Mientras decidías cambiaron las reservas afectadas por este precio. Revisa la lista: las que no tienen decisión están resaltadas.";

/**
 * Flujo de guardado de un elemento del catálogo. Si el precio cambia, antes
 * de guardar consulta las reservas afectadas; si hay alguna, abre el diálogo
 * de decisiones y guarda con ellas. Si la API responde 409 porque aparecieron
 * reservas nuevas sin decisión, vuelve a abrir el diálogo con la lista al día.
 */
export function useGuardadoConPrecio<T>() {
  const operacion = useRef<OperacionGuardado<T> | null>(null);
  const [dialogo, setDialogo] = useState<EstadoDialogoPrecio | null>(null);
  const [fallo, setFallo] = useState<Fallo | null>(null);
  const [enviando, iniciar] = useTransition();

  async function terminar(op: OperacionGuardado<T>, decision: CamposDecisionPrecio, previas?: Decisiones) {
    const r = await op.guardar(decision);
    if (r.ok) {
      setDialogo(null);
      op.alGuardar(r.datos);
      return;
    }
    const sinDecision = r.cuerpo?.reservasSinDecision;
    if (r.status === 409 && sinDecision && op.cambioPrecio) {
      const lista = await op.consultarAfectadas(op.cambioPrecio.nuevo);
      setDialogo((d) => ({
        clave: (d?.clave ?? 0) + 1,
        afectadas: lista.ok && lista.datos.length > 0 ? lista.datos : sinDecision,
        precioAnterior: op.cambioPrecio!.anterior,
        precioNuevo: op.cambioPrecio!.nuevo,
        previas,
        aviso: AVISO_LISTA_CAMBIADA,
        errores: [],
      }));
      return;
    }
    if (previas !== undefined) {
      setDialogo((d) => (d ? { ...d, errores: r.mensajes } : d));
    } else {
      setFallo(r);
    }
  }

  function guardar(op: OperacionGuardado<T>) {
    operacion.current = op;
    setFallo(null);
    iniciar(async () => {
      if (op.cambioPrecio) {
        const r = await op.consultarAfectadas(op.cambioPrecio.nuevo);
        if (!r.ok) {
          setFallo(r);
          return;
        }
        if (r.datos.length > 0) {
          setDialogo((d) => ({
            clave: (d?.clave ?? 0) + 1,
            afectadas: r.datos,
            precioAnterior: op.cambioPrecio!.anterior,
            precioNuevo: op.cambioPrecio!.nuevo,
            errores: [],
          }));
          return;
        }
      }
      await terminar(op, {});
    });
  }

  function confirmar(decision: CamposDecisionPrecio, decisiones: Decisiones) {
    const op = operacion.current;
    if (!op) return;
    setDialogo((d) => (d ? { ...d, errores: [] } : d));
    iniciar(() => terminar(op, decision, decisiones));
  }

  return {
    guardar,
    confirmar,
    cancelar: () => setDialogo(null),
    dialogo,
    fallo,
    limpiarFallo: () => setFallo(null),
    enviando,
  };
}
