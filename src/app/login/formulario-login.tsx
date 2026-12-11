"use client";

import { useActionState } from "react";
import { Alerta } from "@/components/ui/alerta";
import { Boton } from "@/components/ui/boton";
import { Campo, Entrada } from "@/components/ui/campo";
import type { EstadoFormulario } from "@/lib/resultado";
import { iniciarSesion } from "./acciones";

export function FormularioLogin({ siguiente }: { siguiente: string }) {
  const [estado, accion, pendiente] = useActionState<EstadoFormulario, FormData>(
    iniciarSesion,
    {},
  );

  return (
    <form action={accion} className="space-y-5" noValidate>
      {estado.error && <Alerta tipo="error">{estado.error}</Alerta>}
      <input type="hidden" name="next" value={siguiente} />
      <Campo etiqueta="Email" error={estado.erroresCampo?.email}>
        {(p) => (
          <Entrada
            {...p}
            name="email"
            type="email"
            defaultValue={estado.valores?.email}
            autoComplete="username"
            inputMode="email"
            required
            autoFocus
          />
        )}
      </Campo>
      <Campo etiqueta="Contraseña" error={estado.erroresCampo?.password}>
        {(p) => (
          <Entrada
            {...p}
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        )}
      </Campo>
      <Boton type="submit" cargando={pendiente} className="w-full">
        {pendiente ? "Entrando…" : "Entrar"}
      </Boton>
    </form>
  );
}
