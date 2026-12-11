/** Reglas de contraseña de la API: entre 8 y 72 caracteres. */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

export function errorPassword(valor: string): string | null {
  if (valor.length < PASSWORD_MIN) {
    return `Debe tener al menos ${PASSWORD_MIN} caracteres`;
  }
  if (valor.length > PASSWORD_MAX) {
    return `Debe tener como máximo ${PASSWORD_MAX} caracteres`;
  }
  return null;
}

type ResultadoCambio =
  | { ok: true; actual: string; nueva: string }
  | { ok: false; errores: Record<string, string> };

export function validarCambioPassword(datos: {
  actual: string;
  nueva: string;
  confirmacion: string;
}): ResultadoCambio {
  const errores: Record<string, string> = {};
  if (!datos.actual) errores.passwordActual = "Escribe tu contraseña actual";
  const errorNueva = errorPassword(datos.nueva);
  if (errorNueva) errores.passwordNueva = errorNueva;
  else if (datos.nueva === datos.actual) {
    errores.passwordNueva = "La nueva contraseña debe ser distinta de la actual";
  }
  if (datos.confirmacion !== datos.nueva) {
    errores.confirmacion = "Las contraseñas no coinciden";
  }
  return Object.keys(errores).length > 0
    ? { ok: false, errores }
    : { ok: true, actual: datos.actual, nueva: datos.nueva };
}
