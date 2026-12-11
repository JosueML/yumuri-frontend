"use client";

import type { TipoMenu } from "@/lib/api/tipos";
import { formatearDiaSemana, formatearDinero, plural } from "@/lib/formato";
import {
  NOMBRE_TIPO_MENU,
  asignarATodosLosDias,
  claveTurno,
  turnosDelPlan,
  type PlanComidas,
} from "@/lib/reservas/plan-comidas";
import { Selector } from "../ui/campo";

export interface OpcionComida {
  id: number;
  nombre: string;
  /** Null si no se muestran precios (formulario público sin precios). */
  precio: number | null;
  inactiva?: boolean;
}

/**
 * Plan de comidas por día y turno, del día de entrada al de salida (ambos
 * incluidos). Lo usan el formulario del panel y la solicitud pública.
 */
export function EditorPlanComidas({
  dias,
  fechaInicio,
  fechaFin,
  plan,
  opciones,
  onCambiar,
}: {
  dias: string[];
  fechaInicio: string;
  fechaFin: string;
  plan: PlanComidas;
  /** Comidas que se pueden elegir en un turno (con `clave`, la de un día concreto). */
  opciones: (tipoMenu: TipoMenu, clave?: string) => OpcionComida[];
  onCambiar: (plan: PlanComidas) => void;
}) {
  const turnos = turnosDelPlan(plan);

  function cambiarComida(clave: string, comidaId: number) {
    const siguiente = { ...plan };
    if (comidaId) siguiente[clave] = comidaId;
    else delete siguiente[clave];
    onCambiar(siguiente);
  }

  return (
    <div className="space-y-4">
      <details className="rounded-lg bg-stone-50 p-3 text-sm ring-1 ring-stone-200 ring-inset">
        <summary className="cursor-pointer font-medium text-stone-800">Rellenar un turno en todos los días</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {turnos.map((t) => (
            <label key={`${t.tipoMenu}${t.ordenDia}`} className="space-y-1">
              <span className="block text-xs font-medium text-stone-600">{t.nombre}</span>
              <Selector
                aria-label={`${t.nombre} en todos los días`}
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value === "") return;
                  onCambiar(asignarATodosLosDias(plan, dias, t, Number(e.target.value) || null));
                  e.target.value = "";
                }}
              >
                <option value="">Elegir…</option>
                <option value="0">Quitar en todos los días</option>
                {opciones(t.tipoMenu).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </Selector>
            </label>
          ))}
        </div>
      </details>

      <ol className="space-y-3">
        {dias.map((dia) => {
          const servidas = turnos.filter((t) => plan[claveTurno(dia, t.tipoMenu, t.ordenDia)]).length;
          return (
            <li key={dia} className="rounded-lg ring-1 ring-stone-200 ring-inset">
              <div className="flex items-center justify-between border-b border-stone-100 px-3 py-2">
                <p className="text-sm font-medium text-stone-900 capitalize">
                  {formatearDiaSemana(dia)}
                  {dia === fechaInicio && <span className="ml-2 text-xs font-normal text-stone-500">Entrada</span>}
                  {dia === fechaFin && <span className="ml-2 text-xs font-normal text-stone-500">Salida</span>}
                </p>
                <span className="text-xs text-stone-500">{plural(servidas, "comida")}</span>
              </div>
              <div className="grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-3">
                {turnos.map((t) => {
                  const clave = claveTurno(dia, t.tipoMenu, t.ordenDia);
                  return (
                    <label key={clave} className="space-y-1">
                      <span className="block text-xs font-medium text-stone-600">{t.nombre}</span>
                      <Selector
                        value={plan[clave] ?? ""}
                        onChange={(e) => cambiarComida(clave, Number(e.target.value))}
                        aria-label={`${t.nombre} del ${dia}`}
                        className={plan[clave] ? "ring-marca-300" : "text-stone-500"}
                      >
                        <option value="">Sin {NOMBRE_TIPO_MENU[t.tipoMenu].toLowerCase()}</option>
                        {opciones(t.tipoMenu, clave).map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nombre}
                            {c.precio !== null ? ` · ${formatearDinero(c.precio)}` : ""}
                            {c.inactiva ? " (inactiva)" : ""}
                          </option>
                        ))}
                      </Selector>
                    </label>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
