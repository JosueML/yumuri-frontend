"use client";

import { useEffect, useRef, useState } from "react";
import { PROVEEDORES_CAPTCHA, type EstadoCaptcha, type ProveedorCaptcha } from "@/lib/publico/captcha";
import { Alerta } from "../ui/alerta";

/** Lo común de las API de Turnstile, reCAPTCHA v2 y hCaptcha que usa el formulario. */
interface ApiCaptcha {
  render: (
    el: HTMLElement,
    opciones: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
      [opcion: string]: unknown;
    },
  ) => string | number;
  /** reCAPTCHA no lo tiene: basta con quitar el contenedor. */
  remove?: (id: string) => void;
}

type VentanaCaptcha = Partial<Record<"turnstile" | "grecaptcha" | "hcaptcha", ApiCaptcha>> & Record<string, unknown>;

const cargas = new Map<ProveedorCaptcha, Promise<ApiCaptcha>>();

/**
 * Carga una sola vez el script oficial del proveedor y espera a su `onload`
 * (que llega cuando `render` ya se puede usar). Si falla, se podrá reintentar.
 */
export function cargarApiCaptcha(proveedor: ProveedorCaptcha): Promise<ApiCaptcha> {
  const previa = cargas.get(proveedor);
  if (previa) return previa;
  const { script: src, alCargar, global } = PROVEEDORES_CAPTCHA[proveedor];
  const ventana = window as unknown as VentanaCaptcha;
  const carga = new Promise<ApiCaptcha>((resolver, rechazar) => {
    const lista = ventana[global];
    if (lista?.render) return resolver(lista);
    ventana[alCargar] = () => {
      const api = ventana[global];
      if (api) resolver(api);
      else rechazar(new Error("El CAPTCHA no se inicializó"));
    };
    const script = Object.assign(document.createElement("script"), { src, async: true, defer: true });
    script.addEventListener("error", () => {
      cargas.delete(proveedor);
      script.remove();
      rechazar(new Error("No se pudo cargar el CAPTCHA"));
    });
    document.head.appendChild(script);
  });
  cargas.set(proveedor, carga);
  return carga;
}

/**
 * Verificación anti-spam de la solicitud pública. Solo aparece (y solo se carga
 * el script del proveedor) si la configuración la activa. Para reiniciarla tras
 * un envío fallido, el formulario le cambia la `key`.
 */
export function WidgetCaptcha({ estado, onToken }: { estado: EstadoCaptcha; onToken: (token: string | null) => void }) {
  const contenedor = useRef<HTMLDivElement>(null);
  const [falloCarga, setFalloCarga] = useState(false);
  const [intento, setIntento] = useState(0);
  const widget = estado.tipo === "widget" ? estado : null;
  const proveedor = widget?.proveedor ?? null;
  const clave = widget?.clave ?? null;

  useEffect(() => {
    if (!proveedor || !clave) return;
    const el = contenedor.current;
    if (!el) return;
    let vigente = true;
    let api: ApiCaptcha | null = null;
    let id: string | number | null = null;
    // Un elemento propio por montaje: reCAPTCHA no deja volver a pintar en el mismo.
    const hueco = document.createElement("div");
    el.appendChild(hueco);
    onToken(null);
    cargarApiCaptcha(proveedor)
      .then((cargada) => {
        if (!vigente) return;
        api = cargada;
        id = cargada.render(hueco, {
          ...PROVEEDORES_CAPTCHA[proveedor].opciones,
          sitekey: clave,
          callback: (token) => vigente && onToken(token),
          "expired-callback": () => vigente && onToken(null),
          "error-callback": () => vigente && onToken(null),
        });
      })
      .catch(() => {
        if (!vigente) return;
        setFalloCarga(true);
        onToken(null);
      });
    return () => {
      vigente = false;
      if (api?.remove && typeof id === "string") {
        try {
          api.remove(id);
        } catch {
          // El widget ya no existía.
        }
      }
      hueco.remove();
    };
  }, [proveedor, clave, onToken, intento]);

  if (estado.tipo === "inactivo") return null;
  if (estado.tipo === "no-disponible") {
    return (
      <Alerta tipo="error" titulo="No se puede enviar la solicitud en línea ahora mismo">
        {estado.motivo === "sin-clave"
          ? "El campamento exige una verificación anti-spam, pero falta su configuración (la clave pública del CAPTCHA)."
          : `El campamento exige una verificación anti-spam${estado.proveedor ? ` (${estado.proveedor})` : ""} que este formulario no puede mostrar.`}{" "}
        Contacta directamente con el campamento con los datos del pie de página.
      </Alerta>
    );
  }
  return (
    <div className="space-y-1.5" data-proveedor-captcha={estado.proveedor}>
      <p className="text-sm font-medium text-stone-800">Verificación anti-spam</p>
      {falloCarga ? (
        <Alerta tipo="error" titulo="No se pudo cargar la verificación">
          Comprueba tu conexión o que ningún bloqueador impida cargar {PROVEEDORES_CAPTCHA[estado.proveedor].nombre}.{" "}
          <button
            type="button"
            className="font-medium underline"
            onClick={() => {
              setFalloCarga(false);
              setIntento((n) => n + 1);
            }}
          >
            Reintentar
          </button>
        </Alerta>
      ) : null}
      <div ref={contenedor} hidden={falloCarga} />
    </div>
  );
}
