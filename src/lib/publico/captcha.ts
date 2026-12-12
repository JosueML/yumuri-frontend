import type { ConfiguracionPublica, ProveedorCaptcha } from "@/lib/api/tipos";

export type { ProveedorCaptcha };

/** Cómo carga y se llama cada proveedor en el navegador. */
export interface DescriptorCaptcha {
  /** Nombre para los mensajes. */
  nombre: string;
  /** Script oficial, con render explícito y la función global que avisa cuando está listo. */
  script: string;
  /** Función global a la que llama el script al terminar de cargar (`onload`). */
  alCargar: string;
  /** Objeto global con `render`, `reset` (y `remove`, salvo reCAPTCHA). */
  global: "turnstile" | "grecaptcha" | "hcaptcha";
  /** Opciones extra para `render` además de la clave y los callbacks. */
  opciones: Record<string, string>;
}

/**
 * Los tres proveedores que admite la API. Turnstile recibe el idioma en `render`;
 * reCAPTCHA y hCaptcha, en el parámetro `hl` del script. hCaptcha va con
 * `recaptchacompat=off` para no ocupar `window.grecaptcha`.
 */
export const PROVEEDORES_CAPTCHA: Record<ProveedorCaptcha, DescriptorCaptcha> = {
  turnstile: {
    nombre: "Cloudflare Turnstile",
    script: "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=yumuriTurnstileListo",
    alCargar: "yumuriTurnstileListo",
    global: "turnstile",
    opciones: { language: "es" },
  },
  recaptcha: {
    nombre: "Google reCAPTCHA",
    script: "https://www.google.com/recaptcha/api.js?render=explicit&hl=es&onload=yumuriRecaptchaListo",
    alCargar: "yumuriRecaptchaListo",
    global: "grecaptcha",
    opciones: {},
  },
  hcaptcha: {
    nombre: "hCaptcha",
    script: "https://js.hcaptcha.com/1/api.js?render=explicit&hl=es&recaptchacompat=off&onload=yumuriHcaptchaListo",
    alCargar: "yumuriHcaptchaListo",
    global: "hcaptcha",
    opciones: {},
  },
};

export type EstadoCaptcha =
  | { tipo: "inactivo" }
  | { tipo: "widget"; proveedor: ProveedorCaptcha; clave: string }
  | { tipo: "no-disponible"; motivo: "sin-clave" | "proveedor-desconocido"; proveedor: string | null };

function esProveedor(valor: string | null): valor is ProveedorCaptcha {
  return valor !== null && Object.hasOwn(PROVEEDORES_CAPTCHA, valor);
}

/**
 * Qué hacer con el CAPTCHA según la configuración: nada si no está activo;
 * mostrar el widget si el proveedor está soportado y hay clave pública; si no,
 * el formulario no se puede enviar (la API rechazaría la solicitud sin token).
 */
export function estadoCaptcha(captcha: ConfiguracionPublica["captcha"]): EstadoCaptcha {
  if (!captcha.activo) return { tipo: "inactivo" };
  const proveedor = captcha.proveedor;
  if (!esProveedor(proveedor)) return { tipo: "no-disponible", motivo: "proveedor-desconocido", proveedor };
  const clave = captcha.clavePublica?.trim();
  if (!clave) return { tipo: "no-disponible", motivo: "sin-clave", proveedor };
  return { tipo: "widget", proveedor, clave };
}

/** Por qué no se puede enviar todavía, o `null` si el CAPTCHA no lo impide. */
export function bloqueoPorCaptcha(estado: EstadoCaptcha, token: string | null): string | null {
  if (estado.tipo === "no-disponible") return "La verificación anti-spam no está disponible ahora mismo.";
  if (estado.tipo === "widget" && !token) return "Completa la verificación antes de enviar.";
  return null;
}

export const MENSAJE_ERROR_CAPTCHA =
  "No se pudo comprobar la verificación anti-spam o ha caducado. Vuelve a completarla y envía de nuevo.";

/**
 * ¿El 400 de `POST /publico/solicitudes` es por el CAPTCHA? La API lo explica en
 * el mensaje; los demás 400 son de validación de los datos.
 */
export function esErrorCaptcha(status: number, mensajes: string[]): boolean {
  return status === 400 && mensajes.some((m) => /captcha|anti-?spam|verificaci[oó]n/i.test(m));
}

/**
 * Qué mostrar y si hay que reiniciar el widget tras un envío fallido. Los tokens
 * son de un solo uso: si la API llegó a responder, el widget se reinicia siempre
 * para que el siguiente intento lleve uno nuevo.
 */
export function trasEnvioFallido(
  estado: EstadoCaptcha,
  status: number,
  mensajes: string[],
): { mensajes: string[]; esCaptcha: boolean; reiniciar: boolean } {
  const conWidget = estado.tipo === "widget";
  const esCaptcha = conWidget && esErrorCaptcha(status, mensajes);
  return {
    mensajes: esCaptcha ? [MENSAJE_ERROR_CAPTCHA] : mensajes,
    esCaptcha,
    reiniciar: conWidget && status !== 0,
  };
}
