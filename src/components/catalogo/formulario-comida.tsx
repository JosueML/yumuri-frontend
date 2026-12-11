"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { afectadasComida, guardarComida } from "@/app/(panel)/comidas/acciones";
import type { Comida, TipoMenu } from "@/lib/api/tipos";
import {
  codigoComida,
  COMIDA_VACIA,
  leerPrecio,
  validarComida,
  valoresDesdeComida,
  type ErroresCampos,
  type ValoresComida,
} from "@/lib/catalogo/formularios";
import { NOMBRE_TIPO_MENU } from "@/lib/reservas/plan-comidas";
import { AreaTexto, Campo, Entrada, Selector } from "../ui/campo";
import { CampoCasilla, EntradaPrecio } from "./campos";
import { MarcoFormulario } from "./marco-formulario";
import { useGuardadoConPrecio } from "./use-guardado-con-precio";

export function FormularioComida({ comida }: { comida?: Comida }) {
  const router = useRouter();
  const editando = !!comida;
  const [valores, setValores] = useState<ValoresComida>(() => (comida ? valoresDesdeComida(comida) : COMIDA_VACIA));
  const [errores, setErrores] = useState<ErroresCampos<ValoresComida>>({});
  const [exito, setExito] = useState<string | null>(null);
  const flujo = useGuardadoConPrecio<Comida>();

  function cambiar(parcial: Partial<ValoresComida>) {
    setValores((v) => ({ ...v, ...parcial }));
    setExito(null);
    for (const campo of Object.keys(parcial)) {
      if (errores[campo as keyof ValoresComida]) setErrores((e) => ({ ...e, [campo]: undefined }));
    }
  }

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const encontrados = validarComida(valores);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    const precio = leerPrecio(valores.precio)!;
    const id = comida?.id ?? null;
    flujo.guardar({
      cambioPrecio: comida && precio !== comida.precioActual ? { anterior: comida.precioActual, nuevo: precio } : undefined,
      consultarAfectadas: (p) => afectadasComida(comida!.id, p),
      guardar: (decision) => guardarComida(id, valores, decision),
      alGuardar: (guardada) => {
        if (editando) {
          setExito("Cambios guardados.");
          router.refresh();
        } else {
          router.push(`/comidas/${guardada.id}`);
        }
      },
    });
  }

  const cambiaTipo = comida && valores.tipoMenu !== comida.tipoMenu;

  return (
    <MarcoFormulario
      flujo={flujo}
      elemento={comida ? `${codigoComida(comida)} · ${comida.nombre}` : valores.nombre}
      editando={editando}
      exito={exito}
      cancelarHref="/comidas"
      onSubmit={enviar}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          etiqueta="Tipo de menú"
          obligatorio
          error={errores.tipoMenu}
          ayuda={
            cambiaTipo
              ? "Se le asignará un número nuevo dentro del tipo. No se puede si está en reservas abiertas."
              : "El número del ítem (D1, M2…) lo asigna el sistema."
          }
        >
          {(p) => (
            <Selector {...p} value={valores.tipoMenu} onChange={(e) => cambiar({ tipoMenu: e.target.value as TipoMenu | "" })}>
              <option value="">Elige un tipo</option>
              {(Object.keys(NOMBRE_TIPO_MENU) as TipoMenu[]).map((t) => (
                <option key={t} value={t}>
                  {t} · {NOMBRE_TIPO_MENU[t]}
                </option>
              ))}
            </Selector>
          )}
        </Campo>
        <Campo etiqueta="Precio por persona" obligatorio error={errores.precio} ayuda="En USD, con hasta 2 decimales.">
          {(p) => (
            <EntradaPrecio {...p} value={valores.precio} placeholder="0.00" onChange={(e) => cambiar({ precio: e.target.value })} />
          )}
        </Campo>
      </div>
      <Campo etiqueta="Nombre" obligatorio error={errores.nombre}>
        {(p) => (
          <Entrada {...p} value={valores.nombre} maxLength={120} onChange={(e) => cambiar({ nombre: e.target.value })} />
        )}
      </Campo>
      <Campo etiqueta="Descripción" error={errores.descripcion} ayuda="Opcional. Ingredientes o detalles para quien prepara el plan.">
        {(p) => (
          <AreaTexto {...p} rows={3} value={valores.descripcion} maxLength={500} onChange={(e) => cambiar({ descripcion: e.target.value })} />
        )}
      </Campo>
      <CampoCasilla
        etiqueta="Activa"
        ayuda="Solo las comidas activas se ofrecen en reservas nuevas. Desactivarla no cambia las reservas que ya la tienen."
        checked={valores.activo}
        onChange={(activo) => cambiar({ activo })}
      />
    </MarcoFormulario>
  );
}
