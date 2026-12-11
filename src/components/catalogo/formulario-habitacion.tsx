"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { afectadasHabitacion, guardarHabitacion } from "@/app/(panel)/habitaciones/acciones";
import type { Habitacion } from "@/lib/api/tipos";
import {
  HABITACION_VACIA,
  leerPrecio,
  validarHabitacion,
  valoresDesdeHabitacion,
  type ErroresCampos,
  type ValoresHabitacion,
} from "@/lib/catalogo/formularios";
import { AreaTexto, Campo, Entrada } from "../ui/campo";
import { CampoCasilla, EntradaPrecio } from "./campos";
import { MarcoFormulario } from "./marco-formulario";
import { useGuardadoConPrecio } from "./use-guardado-con-precio";

export function FormularioHabitacion({ habitacion }: { habitacion?: Habitacion }) {
  const router = useRouter();
  const editando = !!habitacion;
  const [valores, setValores] = useState<ValoresHabitacion>(() =>
    habitacion ? valoresDesdeHabitacion(habitacion) : HABITACION_VACIA,
  );
  const [errores, setErrores] = useState<ErroresCampos<ValoresHabitacion>>({});
  const [exito, setExito] = useState<string | null>(null);
  const flujo = useGuardadoConPrecio<Habitacion>();

  function cambiar(parcial: Partial<ValoresHabitacion>) {
    setValores((v) => ({ ...v, ...parcial }));
    setExito(null);
    for (const campo of Object.keys(parcial)) {
      if (errores[campo as keyof ValoresHabitacion]) setErrores((e) => ({ ...e, [campo]: undefined }));
    }
  }

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const encontrados = validarHabitacion(valores);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    const precio = leerPrecio(valores.precio)!;
    const id = habitacion?.id ?? null;
    flujo.guardar({
      cambioPrecio:
        habitacion && precio !== habitacion.precioActual ? { anterior: habitacion.precioActual, nuevo: precio } : undefined,
      consultarAfectadas: (p) => afectadasHabitacion(habitacion!.id, p),
      guardar: (decision) => guardarHabitacion(id, valores, decision),
      alGuardar: (guardada) => {
        if (editando) {
          setExito("Cambios guardados.");
          router.refresh();
        } else {
          router.push(`/habitaciones/${guardada.id}`);
        }
      },
    });
  }

  return (
    <MarcoFormulario
      flujo={flujo}
      elemento={habitacion?.nombre ?? valores.nombre}
      editando={editando}
      exito={exito}
      cancelarHref="/habitaciones"
      onSubmit={enviar}
    >
      <Campo etiqueta="Nombre" obligatorio error={errores.nombre}>
        {(p) => <Entrada {...p} value={valores.nombre} maxLength={120} onChange={(e) => cambiar({ nombre: e.target.value })} />}
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Capacidad máxima" obligatorio error={errores.capacidadMax} ayuda="Personas que caben.">
          {(p) => (
            <Entrada
              {...p}
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={valores.capacidadMax}
              onChange={(e) => cambiar({ capacidadMax: e.target.value })}
            />
          )}
        </Campo>
        <Campo etiqueta="Precio por noche" obligatorio error={errores.precio} ayuda="En USD, con hasta 2 decimales.">
          {(p) => (
            <EntradaPrecio {...p} value={valores.precio} placeholder="0.00" onChange={(e) => cambiar({ precio: e.target.value })} />
          )}
        </Campo>
      </div>
      <Campo etiqueta="Descripción" error={errores.descripcion} ayuda="Opcional. Ubicación, camas, baño…">
        {(p) => (
          <AreaTexto {...p} rows={3} value={valores.descripcion} maxLength={500} onChange={(e) => cambiar({ descripcion: e.target.value })} />
        )}
      </Campo>
      <div className="grid gap-3 sm:grid-cols-2">
        <CampoCasilla
          etiqueta="Aire acondicionado"
          checked={valores.aireAcondicionado}
          onChange={(aireAcondicionado) => cambiar({ aireAcondicionado })}
        />
        <CampoCasilla
          etiqueta="Activa"
          ayuda="Solo las activas se ofrecen en reservas nuevas."
          checked={valores.activo}
          onChange={(activo) => cambiar({ activo })}
        />
      </div>
    </MarcoFormulario>
  );
}
