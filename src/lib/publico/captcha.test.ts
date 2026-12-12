import { describe, expect, it } from "vitest";
import {
  bloqueoPorCaptcha,
  esErrorCaptcha,
  estadoCaptcha,
  MENSAJE_ERROR_CAPTCHA,
  PROVEEDORES_CAPTCHA,
  trasEnvioFallido,
  type EstadoCaptcha,
} from "./captcha";

describe("estadoCaptcha", () => {
  it("sin CAPTCHA activo no hace nada, aunque venga proveedor o clave", () => {
    expect(estadoCaptcha({ activo: false, proveedor: null, clavePublica: null })).toEqual({ tipo: "inactivo" });
    expect(estadoCaptcha({ activo: false, proveedor: "turnstile", clavePublica: "0xABC" })).toEqual({ tipo: "inactivo" });
  });

  it.each(["turnstile", "recaptcha", "hcaptcha"] as const)("muestra el widget de %s con su clave pública", (proveedor) => {
    expect(estadoCaptcha({ activo: true, proveedor, clavePublica: " clave-1 " })).toEqual({
      tipo: "widget",
      proveedor,
      clave: "clave-1",
    });
  });

  it("bloquea el envío si está activo pero falta la clave pública", () => {
    for (const clavePublica of [null, "", "   "]) {
      expect(estadoCaptcha({ activo: true, proveedor: "hcaptcha", clavePublica })).toEqual({
        tipo: "no-disponible",
        motivo: "sin-clave",
        proveedor: "hcaptcha",
      });
    }
  });

  it("bloquea el envío si el proveedor es desconocido o no viene", () => {
    expect(estadoCaptcha({ activo: true, proveedor: "otro", clavePublica: "x" })).toEqual({
      tipo: "no-disponible",
      motivo: "proveedor-desconocido",
      proveedor: "otro",
    });
    expect(estadoCaptcha({ activo: true, proveedor: null, clavePublica: "x" })).toMatchObject({
      motivo: "proveedor-desconocido",
    });
    // No vale cualquier propiedad heredada de Object.
    expect(estadoCaptcha({ activo: true, proveedor: "toString", clavePublica: "x" })).toMatchObject({
      tipo: "no-disponible",
    });
  });
});

describe("PROVEEDORES_CAPTCHA", () => {
  it("carga el script oficial de cada proveedor con render explícito y su onload", () => {
    const hosts = Object.fromEntries(
      Object.entries(PROVEEDORES_CAPTCHA).map(([p, d]) => [p, new URL(d.script).host]),
    );
    expect(hosts).toEqual({
      turnstile: "challenges.cloudflare.com",
      recaptcha: "www.google.com",
      hcaptcha: "js.hcaptcha.com",
    });
    for (const d of Object.values(PROVEEDORES_CAPTCHA)) {
      const url = new URL(d.script);
      expect(url.protocol).toBe("https:");
      expect(url.searchParams.get("render")).toBe("explicit");
      expect(url.searchParams.get("onload")).toBe(d.alCargar);
    }
  });

  it("usa el objeto global de cada proveedor y el español", () => {
    expect(PROVEEDORES_CAPTCHA.turnstile).toMatchObject({ global: "turnstile", opciones: { language: "es" } });
    expect(PROVEEDORES_CAPTCHA.recaptcha.global).toBe("grecaptcha");
    expect(new URL(PROVEEDORES_CAPTCHA.recaptcha.script).searchParams.get("hl")).toBe("es");
    expect(PROVEEDORES_CAPTCHA.hcaptcha.global).toBe("hcaptcha");
    expect(new URL(PROVEEDORES_CAPTCHA.hcaptcha.script).searchParams.get("recaptchacompat")).toBe("off");
  });
});

const widget: EstadoCaptcha = { tipo: "widget", proveedor: "recaptcha", clave: "k" };

describe("bloqueoPorCaptcha", () => {
  it("no bloquea sin CAPTCHA ni con un token", () => {
    expect(bloqueoPorCaptcha({ tipo: "inactivo" }, null)).toBeNull();
    expect(bloqueoPorCaptcha(widget, "token")).toBeNull();
  });

  it("pide completar la verificación si falta el token", () => {
    expect(bloqueoPorCaptcha(widget, null)).toBe("Completa la verificación antes de enviar.");
  });

  it("bloquea siempre si el CAPTCHA no está disponible", () => {
    expect(bloqueoPorCaptcha({ tipo: "no-disponible", motivo: "sin-clave", proveedor: "turnstile" }, "t")).toMatch(
      /no está disponible/,
    );
  });
});

describe("esErrorCaptcha", () => {
  it("reconoce el 400 del CAPTCHA por su mensaje", () => {
    expect(esErrorCaptcha(400, ["La verificación CAPTCHA no es válida"])).toBe(true);
    expect(esErrorCaptcha(400, ["captchaToken must be a string"])).toBe(true);
    expect(esErrorCaptcha(400, ["Falló la verificación anti-spam"])).toBe(true);
  });

  it("no confunde otros errores", () => {
    expect(esErrorCaptcha(400, ["El mínimo es de 10 personas"])).toBe(false);
    expect(esErrorCaptcha(409, ["captcha"])).toBe(false);
  });
});

describe("trasEnvioFallido", () => {
  it("con widget, un 400 de CAPTCHA da un mensaje claro y reinicia el widget", () => {
    expect(trasEnvioFallido(widget, 400, ["Invalid captcha token"])).toEqual({
      mensajes: [MENSAJE_ERROR_CAPTCHA],
      esCaptcha: true,
      reiniciar: true,
    });
  });

  it("con widget, otros errores de la API conservan su mensaje pero reinician el token gastado", () => {
    expect(trasEnvioFallido(widget, 409, ["Fechas ocupadas"])).toEqual({
      mensajes: ["Fechas ocupadas"],
      esCaptcha: false,
      reiniciar: true,
    });
  });

  it("sin respuesta de la API el token no se gastó y no se reinicia", () => {
    expect(trasEnvioFallido(widget, 0, ["Sin conexión"]).reiniciar).toBe(false);
  });

  it("sin CAPTCHA no cambia nada", () => {
    expect(trasEnvioFallido({ tipo: "inactivo" }, 400, ["captcha"])).toEqual({
      mensajes: ["captcha"],
      esCaptcha: false,
      reiniciar: false,
    });
  });
});
