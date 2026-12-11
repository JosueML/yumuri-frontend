"use client";

import { useEffect, useRef } from "react";
import type { EstadoCaptcha } from "@/lib/publico/disponibilidad";
import { Alerta } from "../ui/alerta";

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opciones: {
          sitekey: string;
          language?: string;
          callback: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        },
      ) => string;
      remove: (id: string) => void;
    };
  }
}

const SCRIPT_TURNSTILE = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

function cargarScript(src: string): Promise<void> {
  const existente = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
  if (existente?.dataset.cargado) return Promise.resolve();
  return new Promise((resolver, rechazar) => {
    const script = existente ?? Object.assign(document.createElement("script"), { src, async: true, defer: true });
    script.addEventListener("load", () => {
      script.dataset.cargado = "1";
      resolver();
    });
    script.addEventListener("error", () => rechazar(new Error("No se pudo cargar el CAPTCHA")));
    if (!existente) document.head.appendChild(script);
  });
}

/**
 * Verificación anti-spam de la solicitud pública. Solo aparece si la
 * configuración la activa; hoy la API no tiene proveedor y no se muestra.
 */
export function WidgetCaptcha({ estado, onToken }: { estado: EstadoCaptcha; onToken: (token: string | null) => void }) {
  const contenedor = useRef<HTMLDivElement>(null);
  const clave = estado.tipo === "widget" ? estado.clave : null;

  useEffect(() => {
    if (!clave || !contenedor.current) return;
    let id: string | null = null;
    let vigente = true;
    cargarScript(SCRIPT_TURNSTILE)
      .then(() => {
        if (!vigente || !contenedor.current || !window.turnstile) return;
        id = window.turnstile.render(contenedor.current, {
          sitekey: clave,
          language: "es",
          callback: (token) => onToken(token),
          "expired-callback": () => onToken(null),
          "error-callback": () => onToken(null),
        });
      })
      .catch(() => onToken(null));
    return () => {
      vigente = false;
      if (id && window.turnstile) window.turnstile.remove(id);
    };
  }, [clave, onToken]);

  if (estado.tipo === "inactivo") return null;
  if (estado.tipo === "no-disponible") {
    return (
      <Alerta tipo="error" titulo="No se puede enviar la solicitud en línea ahora mismo">
        El campamento exige una verificación anti-spam
        {estado.proveedor ? ` (${estado.proveedor})` : ""} que este formulario no puede mostrar. Contacta directamente con
        el campamento con los datos del pie de página.
      </Alerta>
    );
  }
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-stone-800">Verificación</p>
      <div ref={contenedor} />
    </div>
  );
}
