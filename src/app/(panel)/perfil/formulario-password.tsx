"use client";

import { useActionState, useEffect, useRef } from "react";
import { Alerta, ErroresApi } from "@/components/ui/alerta";
import { Boton } from "@/components/ui/boton";
import { Campo, Entrada } from "@/components/ui/campo";
import type { EstadoFormulario } from "@/lib/resultado";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/validacion/password";
import { cambiarPassword } from "./acciones";

export function FormularioPassword() {
  const [estado, accion, pendiente] = useActionState<EstadoFormulario, FormData>(
    cambiarPassword,
    {},
  );
  const formulario = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (estado.exito) formulario.current?.reset();
  }, [estado]);

  return (
    <form ref={formulario} action={accion} className="space-y-4" noValidate>
      {estado.exito && <Alerta tipo="exito">{estado.exito}</Alerta>}
      {estado.errores && <ErroresApi mensajes={estado.errores} />}
      <Campo etiqueta="Contraseña actual" error={estado.erroresCampo?.passwordActual}>
        {(p) => (
          <Entrada {...p} name="passwordActual" type="password" autoComplete="current-password" required />
        )}
      </Campo>
      <Campo
        etiqueta="Nueva contraseña"
        ayuda={`Entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres.`}
        error={estado.erroresCampo?.passwordNueva}
      >
        {(p) => (
          <Entrada
            {...p}
            name="passwordNueva"
            type="password"
            autoComplete="new-password"
            minLength={PASSWORD_MIN}
            maxLength={PASSWORD_MAX}
            required
          />
        )}
      </Campo>
      <Campo etiqueta="Repite la nueva contraseña" error={estado.erroresCampo?.confirmacion}>
        {(p) => (
          <Entrada {...p} name="confirmacion" type="password" autoComplete="new-password" required />
        )}
      </Campo>
      <Boton type="submit" cargando={pendiente}>
        Cambiar contraseña
      </Boton>
    </form>
  );
}
