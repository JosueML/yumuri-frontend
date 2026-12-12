import { request } from "@playwright/test";
import type { ConfiguracionPublica } from "../src/lib/api/tipos";
import { API_URL, expect, ipUnica, test } from "./utilidades";

/**
 * Sin CAPTCHA activo en la API, `/solicitar` sigue como siempre: ni widget ni
 * scripts de proveedores, y el botón de envío disponible. El envío completo lo
 * cubre `publico.spec.ts`.
 */
let config: ConfiguracionPublica | null = null;

test.beforeAll(async () => {
  const ctx = await request.newContext({ baseURL: API_URL, extraHTTPHeaders: { "X-Forwarded-For": ipUnica() } });
  const res = await ctx.get("/publico/configuracion");
  config = res.ok() ? ((await res.json()) as ConfiguracionPublica) : null;
  await ctx.dispose();
});

const PROVEEDORES = /challenges\.cloudflare\.com|google\.com\/recaptcha|recaptcha\.net|hcaptcha\.com/;

test("sin CAPTCHA activo, /solicitar no carga ningún proveedor ni muestra verificación", async ({ page }) => {
  test.skip(!config, "La API no tiene los endpoints públicos (/publico)");
  test.skip(!config!.solicitudPublicaHabilitada, "Solicitudes públicas desactivadas en la API");
  test.skip(config!.captcha.activo, "La API tiene un CAPTCHA activo");

  const peticiones: string[] = [];
  page.on("request", (r) => {
    if (PROVEEDORES.test(r.url())) peticiones.push(r.url());
  });

  await page.goto("/solicitar");
  await expect(page.getByLabel("Nombre de la iglesia")).toBeVisible();
  await expect(page.getByText("Verificación anti-spam")).toHaveCount(0);
  await expect(page.getByText("No se puede enviar la solicitud en línea ahora mismo")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Enviar solicitud" })).toBeEnabled();
  await expect(page.locator("script[src*='api.js']")).toHaveCount(0);
  expect(peticiones).toEqual([]);
});
