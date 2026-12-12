import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EstadoCaptcha } from "@/lib/publico/captcha";

type Ventana = Window & Record<string, unknown>;
const ventana = window as unknown as Ventana;

/** El módulo guarda la carga de cada script: cada test empieza de cero. */
async function importar() {
  vi.resetModules();
  return (await import("./widget-captcha")).WidgetCaptcha;
}

function scripts() {
  return [...document.head.querySelectorAll("script")].map((s) => s.src);
}

function apiFalsa() {
  const opciones: Array<Record<string, unknown>> = [];
  return {
    opciones,
    render: vi.fn((_el: HTMLElement, o: Record<string, unknown>) => {
      opciones.push(o);
      return "w1";
    }),
    remove: vi.fn(),
  };
}

beforeEach(() => {
  document.head.innerHTML = "";
});

afterEach(() => {
  for (const g of ["turnstile", "grecaptcha", "hcaptcha", "yumuriTurnstileListo", "yumuriRecaptchaListo", "yumuriHcaptchaListo"]) {
    delete ventana[g];
  }
});

describe("WidgetCaptcha", () => {
  it("sin CAPTCHA activo no pinta nada ni carga scripts", async () => {
    const WidgetCaptcha = await importar();
    const { container } = render(<WidgetCaptcha estado={{ tipo: "inactivo" }} onToken={() => {}} />);
    expect(container).toBeEmptyDOMElement();
    expect(scripts()).toEqual([]);
  });

  it("avisa si falta la clave pública y no carga el script", async () => {
    const WidgetCaptcha = await importar();
    render(
      <WidgetCaptcha estado={{ tipo: "no-disponible", motivo: "sin-clave", proveedor: "turnstile" }} onToken={() => {}} />,
    );
    expect(screen.getByText("No se puede enviar la solicitud en línea ahora mismo")).toBeInTheDocument();
    expect(screen.getByText(/falta su configuración \(la clave pública del CAPTCHA\)/)).toBeInTheDocument();
    expect(scripts()).toEqual([]);
  });

  it.each([
    ["turnstile", "https://challenges.cloudflare.com/turnstile/v0/api.js", "turnstile", "yumuriTurnstileListo"],
    ["recaptcha", "https://www.google.com/recaptcha/api.js", "grecaptcha", "yumuriRecaptchaListo"],
    ["hcaptcha", "https://js.hcaptcha.com/1/api.js", "hcaptcha", "yumuriHcaptchaListo"],
  ] as const)("con %s carga su script, pinta el widget y entrega el token", async (proveedor, script, global, alCargar) => {
    const WidgetCaptcha = await importar();
    const onToken = vi.fn();
    const estado: EstadoCaptcha = { tipo: "widget", proveedor, clave: "clave-publica" };
    const { unmount } = render(<WidgetCaptcha estado={estado} onToken={onToken} />);

    expect(scripts()).toHaveLength(1);
    expect(scripts()[0].startsWith(`${script}?`)).toBe(true);

    const api = apiFalsa();
    ventana[global] = api;
    await act(async () => (ventana[alCargar] as () => void)());

    expect(api.render).toHaveBeenCalledTimes(1);
    expect(api.opciones[0]).toMatchObject({ sitekey: "clave-publica" });
    act(() => (api.opciones[0].callback as (t: string) => void)("token-1"));
    expect(onToken).toHaveBeenLastCalledWith("token-1");
    act(() => (api.opciones[0]["expired-callback"] as () => void)());
    expect(onToken).toHaveBeenLastCalledWith(null);

    unmount();
    expect(api.remove).toHaveBeenCalledWith("w1");
  });

  it("si el script no carga, lo explica y deja reintentar", async () => {
    const WidgetCaptcha = await importar();
    render(<WidgetCaptcha estado={{ tipo: "widget", proveedor: "hcaptcha", clave: "k" }} onToken={() => {}} />);
    const [script] = document.head.querySelectorAll("script");
    await act(async () => {
      script.dispatchEvent(new Event("error"));
    });
    expect(screen.getByText("No se pudo cargar la verificación")).toBeInTheDocument();
    expect(scripts()).toEqual([]);

    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(scripts()).toHaveLength(1);
    expect(screen.queryByText("No se pudo cargar la verificación")).toBeNull();
  });
});
