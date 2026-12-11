"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { guardarUsuario } from "@/app/(panel)/usuarios/acciones";
import type { Rol, Usuario } from "@/lib/api/tipos";
import { DESCRIPCION_ROL, NOMBRE_ROL } from "@/lib/permisos";
import {
  USUARIO_VACIO,
  validarUsuario,
  valoresDesdeUsuario,
  type ErroresUsuario,
  type ValoresUsuario,
} from "@/lib/usuarios/formulario";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/validacion/password";
import { Alerta, ErroresApi } from "../ui/alerta";
import { Boton, BotonEnlace } from "../ui/boton";
import { Campo, Entrada } from "../ui/campo";
import { cn } from "../ui/cn";

const ROLES: Rol[] = ["admin", "staff", "viewer"];

export function FormularioUsuario({ usuario, esYo = false }: { usuario?: Usuario; esYo?: boolean }) {
  const router = useRouter();
  const editando = !!usuario;
  const [valores, setValores] = useState<ValoresUsuario>(() => (usuario ? valoresDesdeUsuario(usuario) : USUARIO_VACIO));
  const [errores, setErrores] = useState<ErroresUsuario>({});
  const [erroresApi, setErroresApi] = useState<{ status: number; mensajes: string[] } | null>(null);
  const [exito, setExito] = useState<string | null>(null);
  const [enviando, iniciar] = useTransition();

  function cambiar(parcial: Partial<ValoresUsuario>) {
    setValores((v) => ({ ...v, ...parcial }));
    setExito(null);
    const limpiar = Object.keys(parcial).filter((k) => errores[k as keyof ValoresUsuario]);
    if (limpiar.length > 0) setErrores((e) => ({ ...e, ...Object.fromEntries(limpiar.map((k) => [k, undefined])) }));
  }

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const encontrados = validarUsuario(valores, editando);
    setErrores(encontrados);
    setErroresApi(null);
    if (Object.keys(encontrados).length > 0) return;
    iniciar(async () => {
      const r = await guardarUsuario(usuario?.id ?? null, valores);
      if (!r.ok) {
        setErroresApi({ status: r.status, mensajes: r.mensajes });
        return;
      }
      if (!editando) {
        router.push(`/usuarios/${r.datos.id}`);
        return;
      }
      // Quien se quita a sí mismo el rol de admin ya no puede seguir aquí.
      if (esYo && r.datos.rol !== "admin") {
        router.push("/");
        router.refresh();
        return;
      }
      setValores((v) => ({ ...v, password: "", confirmacion: "" }));
      setExito("Cambios guardados.");
      router.refresh();
    });
  }

  const quitaseAdmin = esYo && valores.rol !== "admin";

  return (
    <form onSubmit={enviar} noValidate className="space-y-5">
      {erroresApi && (
        <ErroresApi
          mensajes={erroresApi.mensajes}
          titulo={erroresApi.status === 409 ? "Ese email no se puede usar" : "No se pudo guardar"}
        />
      )}
      {exito && <Alerta tipo="exito">{exito}</Alerta>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Email" obligatorio error={errores.email} ayuda="Con él inicia sesión.">
          {(p) => (
            <Entrada {...p} type="email" autoComplete="off" value={valores.email} onChange={(e) => cambiar({ email: e.target.value })} />
          )}
        </Campo>
        <Campo
          etiqueta="Nombre"
          error={errores.nombre}
          ayuda={editando && usuario?.nombre ? "No se puede dejar vacío una vez puesto." : "Opcional."}
        >
          {(p) => <Entrada {...p} autoComplete="off" value={valores.nombre} onChange={(e) => cambiar({ nombre: e.target.value })} />}
        </Campo>
      </div>

      <fieldset>
        <legend className="mb-1.5 block text-sm font-medium text-stone-800">
          Rol
          <span className="text-rose-600" aria-hidden>
            {" "}
            *
          </span>
        </legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {ROLES.map((rol) => (
            <label
              key={rol}
              className={cn(
                "flex cursor-pointer items-start gap-2.5 rounded-lg p-3 ring-1 ring-inset transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-marca-600",
                valores.rol === rol ? "bg-marca-50/70 ring-marca-400" : "ring-stone-200 hover:bg-stone-50",
              )}
            >
              <input
                type="radio"
                name="rol"
                value={rol}
                checked={valores.rol === rol}
                onChange={() => cambiar({ rol })}
                className="mt-0.5 size-4 accent-marca-700"
              />
              <span>
                <span className="block text-sm font-medium text-stone-900">{NOMBRE_ROL[rol]}</span>
                <span className="block text-xs text-stone-500">{DESCRIPCION_ROL[rol]}</span>
              </span>
            </label>
          ))}
        </div>
        {errores.rol && <p className="mt-1.5 text-xs font-medium text-rose-700">{errores.rol}</p>}
        {quitaseAdmin && (
          <Alerta tipo="aviso" className="mt-3">
            Estás editando tu propio usuario: si dejas de ser administrador perderás el acceso a esta sección al guardar.
          </Alerta>
        )}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          etiqueta={editando ? "Nueva contraseña" : "Contraseña"}
          obligatorio={!editando}
          error={errores.password}
          ayuda={
            editando
              ? "Déjala vacía para no cambiarla."
              : `Entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres. Compártela con la persona por un canal seguro.`
          }
        >
          {(p) => (
            <Entrada
              {...p}
              type="password"
              autoComplete="new-password"
              value={valores.password}
              onChange={(e) => cambiar({ password: e.target.value })}
            />
          )}
        </Campo>
        <Campo etiqueta="Repite la contraseña" obligatorio={!editando} error={errores.confirmacion}>
          {(p) => (
            <Entrada
              {...p}
              type="password"
              autoComplete="new-password"
              value={valores.confirmacion}
              disabled={editando && !valores.password}
              onChange={(e) => cambiar({ confirmacion: e.target.value })}
            />
          )}
        </Campo>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-stone-100 pt-4 sm:flex-row sm:justify-end">
        <BotonEnlace href="/usuarios" variante="secundario">
          {editando ? "Volver" : "Cancelar"}
        </BotonEnlace>
        <Boton type="submit" cargando={enviando}>
          {editando ? "Guardar cambios" : "Crear usuario"}
        </Boton>
      </div>
    </form>
  );
}
