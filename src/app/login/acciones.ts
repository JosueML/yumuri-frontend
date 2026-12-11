"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { authApi } from "@/lib/api/endpoints";
import { ApiError, ApiNoDisponibleError } from "@/lib/api/errores";
import { destinoSeguro } from "@/lib/destino";
import type { EstadoFormulario } from "@/lib/resultado";
import { clientePublico, guardarToken } from "@/lib/sesion";

const esquemaLogin = z.object({
  email: z.string().trim().min(1, "Escribe tu email").email("El email no es válido"),
  password: z.string().min(1, "Escribe tu contraseña"),
});

export async function iniciarSesion(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const email = String(formData.get("email") ?? "");
  const valores = { email };
  const datos = esquemaLogin.safeParse({
    email,
    password: formData.get("password"),
  });
  if (!datos.success) {
    const erroresCampo: Record<string, string> = {};
    for (const issue of datos.error.issues) {
      const campo = String(issue.path[0]);
      erroresCampo[campo] ??= issue.message;
    }
    return { erroresCampo, valores };
  }

  try {
    const respuesta = await authApi.login(
      await clientePublico(),
      datos.data.email,
      datos.data.password,
    );
    await guardarToken(respuesta.access_token);
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) {
        return { error: "Email o contraseña incorrectos.", valores };
      }
      if (error.status === 429) {
        return {
          error:
            "Demasiados intentos de inicio de sesión. Espera un minuto y vuelve a intentarlo.",
          valores,
        };
      }
      return { error: error.message, valores };
    }
    if (error instanceof ApiNoDisponibleError) return { error: error.message, valores };
    throw error;
  }

  redirect(destinoSeguro(formData.get("next")));
}
