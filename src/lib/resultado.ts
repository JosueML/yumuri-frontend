import type { CuerpoError } from "./api/errores";

/** Resultado de una server action, serializable para el cliente. */
export type Resultado<T = void> =
  | { ok: true; datos: T }
  | {
      ok: false;
      /** 0 si la API no respondió. */
      status: number;
      mensaje: string;
      mensajes: string[];
      cuerpo: CuerpoError | null;
    };

/** Estado de un formulario con useActionState. */
export interface EstadoFormulario {
  error?: string;
  errores?: string[];
  erroresCampo?: Record<string, string>;
  exito?: string;
  /** Valores enviados, para no perderlos cuando React reinicia el formulario tras la acción. */
  valores?: Record<string, string>;
  /** Cambia en cada envío para que el cliente pueda reaccionar (p. ej. vaciar el formulario). */
  envio?: number;
}
