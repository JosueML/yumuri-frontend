"use server";

import type { CamposDecisionPrecio } from "@/lib/api/endpoints";
import { comidasApi } from "@/lib/api/endpoints";
import type { Comida, ReservaAfectada } from "@/lib/api/tipos";
import { accionesCatalogo } from "@/lib/catalogo/acciones-servidor";
import { cambiosComida, datosComida, validarComida, type ValoresComida } from "@/lib/catalogo/formularios";
import type { Resultado } from "@/lib/resultado";

const acciones = accionesCatalogo({
  api: comidasApi,
  ruta: "/comidas",
  validar: validarComida,
  datos: datosComida,
  cambios: cambiosComida,
});

export async function guardarComida(
  id: number | null,
  valores: ValoresComida,
  decision?: CamposDecisionPrecio,
): Promise<Resultado<Comida>> {
  return acciones.guardar(id, valores, decision);
}

export async function afectadasComida(id: number, precio: number): Promise<Resultado<ReservaAfectada[]>> {
  return acciones.afectadas(id, precio);
}

export async function eliminarComida(id: number): Promise<Resultado<{ deleted: boolean }>> {
  return acciones.eliminar(id);
}
