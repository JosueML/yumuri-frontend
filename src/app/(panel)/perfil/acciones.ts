"use server";

import { ejecutar } from "@/lib/acciones";
import { authApi } from "@/lib/api/endpoints";
import type { EstadoFormulario } from "@/lib/resultado";
import { validarCambioPassword } from "@/lib/validacion/password";

export async function cambiarPassword(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const validacion = validarCambioPassword({
    actual: String(formData.get("passwordActual") ?? ""),
    nueva: String(formData.get("passwordNueva") ?? ""),
    confirmacion: String(formData.get("confirmacion") ?? ""),
  });
  if (!validacion.ok) return { erroresCampo: validacion.errores };

  const resultado = await ejecutar((c) =>
    authApi.cambiarPassword(c, validacion.actual, validacion.nueva),
  );
  if (!resultado.ok) {
    return { errores: resultado.mensajes, envio: Date.now() };
  }
  return { exito: "Contraseña actualizada.", envio: Date.now() };
}
