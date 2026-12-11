import { request } from "@playwright/test";
import type { ConfiguracionPublica } from "../src/lib/api/tipos";
import { API_URL, apiComoAdmin, asegurarCatalogo, crearReservaApi, dia as diaBase, expect, ipUnica, test } from "./utilidades";

/**
 * Páginas públicas (sin sesión). Necesitan los endpoints /publico de la API;
 * si la API aún no los tiene (404), los tests se saltan.
 */
let config: ConfiguracionPublica | null = null;

test.beforeAll(async () => {
  const ctx = await request.newContext({ baseURL: API_URL, extraHTTPHeaders: { "X-Forwarded-For": ipUnica() } });
  const res = await ctx.get("/publico/configuracion");
  config = res.ok() ? ((await res.json()) as ConfiguracionPublica) : null;
  await ctx.dispose();
  if (config) await asegurarCatalogo();
});

test.beforeEach(() => {
  test.skip(!config, "La API no tiene los endpoints públicos (/publico)");
});

const S = Date.now().toString(36).slice(-5);
/** Fechas propias y aleatorias: no chocan con las reservas aprobadas de otros tests o ejecuciones. */
const DESPLAZAMIENTO = 20_000 + Math.floor(Math.random() * 20_000);
const dia = (n: number) => diaBase(DESPLAZAMIENTO + n);

async function reservasConIglesia(nombre: string) {
  const api = await apiComoAdmin();
  const lista = (await (await api.get("/reservaciones")).json()) as Array<{ id: number; nombreIglesia: string; estado: string }>;
  await api.dispose();
  return lista.filter((r) => r.nombreIglesia === nombre);
}

test("muestra el nombre y el contacto del campamento desde la configuración, sin sesión", async ({ page }) => {
  await page.goto("/solicitar");
  await expect(page).toHaveURL(/\/solicitar$/);
  const { nombre, telefono, email } = config!.campamento;
  await expect(page.getByRole("banner").getByText(nombre, { exact: true })).toBeVisible();
  const contacto = page.locator("address");
  await expect(contacto.getByText(nombre)).toBeVisible();
  if (telefono) await expect(contacto.getByRole("link", { name: telefono })).toBeVisible();
  if (email) await expect(contacto.getByRole("link", { name: email })).toBeVisible();
  await expect(page).toHaveTitle(new RegExp(nombre));
  await expect(page.getByRole("link", { name: "Acceso del personal" })).toHaveAttribute("href", "/login");
});

test("el login y la raíz enlazan a las páginas públicas, que cargan sin sesión", async ({ page }) => {
  // La raíz sin sesión lleva al login, que muestra los accesos para iglesias.
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText("El inicio de sesión es solo para el personal del campamento")).toBeAttached();

  const solicitar = page.getByRole("link", { name: "¿Eres de una iglesia? Solicita una reserva" });
  const disponibilidad = page.getByRole("link", { name: "Ver fechas disponibles" });
  await expect(solicitar).toHaveCount(config!.solicitudPublicaHabilitada ? 1 : 0);
  await expect(disponibilidad).toHaveCount(config!.disponibilidadPublica ? 1 : 0);

  if (config!.solicitudPublicaHabilitada) {
    await solicitar.click();
    await expect(page).toHaveURL(/\/solicitar$/);
    await expect(page.getByRole("heading", { level: 1, name: "Solicitar una reserva" })).toBeVisible();
    // Enlace de vuelta al login desde el layout público.
    await page.getByRole("link", { name: "Acceso del personal" }).click();
    await expect(page).toHaveURL(/\/login$/);
  }
  if (config!.disponibilidadPublica) {
    await page.getByRole("link", { name: "Ver fechas disponibles" }).click();
    await expect(page).toHaveURL(/\/disponibilidad$/);
    await expect(page.getByRole("heading", { level: 1, name: "Disponibilidad" })).toBeVisible();
  }
});

test("envía una solicitud con habitaciones y comidas del catálogo", async ({ page }) => {
  test.skip(!config!.solicitudPublicaHabilitada, "Solicitudes públicas desactivadas en la API");
  const iglesia = `Iglesia Pública ${S}`;
  await page.goto("/solicitar");

  // Validación en el cliente: el mínimo de personas sale de la configuración.
  await page.getByRole("spinbutton", { name: "Personas" }).fill(String(config!.personasMinimas - 1));
  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  await expect(page.getByText("Revisa los campos marcados")).toBeVisible();
  await expect(page.getByText(`El mínimo es de ${config!.personasMinimas} personas`)).toBeVisible();

  await page.getByLabel("Nombre de la iglesia").fill(iglesia);
  await page.getByLabel("Persona de contacto").fill("Pastor Público");
  await page.getByLabel("Teléfono").fill("+53 5222 3333");
  await page.getByLabel("Email").fill("contacto@iglesia.test");
  await page.getByLabel("Entrada").fill(dia(40));
  await page.getByLabel("Salida").fill(dia(42));
  await page.getByRole("spinbutton", { name: "Personas" }).fill(String(config!.personasMinimas));

  if (config!.disponibilidadPublica) {
    await expect(page.getByText("Las fechas están libres")).toBeVisible();
  }

  await page.getByRole("checkbox", { name: /Cabaña E2E A/ }).check();
  await page.getByText("Rellenar un turno en todos los días").click();
  await page.getByLabel("Desayuno en todos los días").selectOption({ label: "Desayuno E2E" });

  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  await expect(page.getByRole("heading", { name: "Solicitud enviada" })).toBeVisible();
  await expect(page.getByLabel("Código de solicitud")).toHaveText(/^SOL-\d+$/);

  const guardadas = await reservasConIglesia(iglesia);
  expect(guardadas).toHaveLength(1);
  expect(guardadas[0].estado).toBe("P");

  await page.getByRole("button", { name: "Enviar otra solicitud" }).click();
  await expect(page.getByLabel("Nombre de la iglesia")).toHaveValue("");
});

test("el campo trampa oculto descarta la solicitud sin avisar", async ({ page }) => {
  test.skip(!config!.solicitudPublicaHabilitada, "Solicitudes públicas desactivadas en la API");
  const iglesia = `Iglesia Robot ${S}`;
  await page.goto("/solicitar");

  // Una persona no ve el campo (ni lo alcanza con el teclado).
  const trampa = page.locator("#sitioWeb");
  await expect(trampa).toHaveAttribute("tabindex", "-1");
  await expect(trampa).not.toBeInViewport();

  await page.getByLabel("Nombre de la iglesia").fill(iglesia);
  await page.getByLabel("Persona de contacto").fill("Bot");
  await page.getByLabel("Teléfono").fill("+53 5000 0001");
  await page.getByLabel("Entrada").fill(dia(50));
  await page.getByLabel("Salida").fill(dia(51));
  await trampa.fill("https://spam.example", { force: true });
  await page.getByRole("button", { name: "Enviar solicitud" }).click();

  await expect(page.getByRole("heading", { name: "Solicitud enviada" })).toBeVisible();
  expect(await reservasConIglesia(iglesia)).toHaveLength(0);
});

test("consulta la disponibilidad y el calendario de días ocupados", async ({ page }) => {
  test.skip(!config!.disponibilidadPublica, "Disponibilidad pública desactivada en la API");
  const inicio = dia(60);
  const fin = dia(62);
  const api = await apiComoAdmin();
  const reserva = await crearReservaApi(api, { nombreIglesia: `Iglesia Ocupa ${S}`, fechaInicio: inicio, fechaFin: fin });
  const aprobar = await api.post(`/reservaciones/${reserva.id}/aprobar`, { data: {} });
  expect(aprobar.ok(), await aprobar.text()).toBeTruthy();
  await api.dispose();

  await page.goto("/disponibilidad");
  await page.getByLabel("Entrada").fill(dia(61));
  await page.getByLabel("Salida").fill(dia(64));
  await page.getByRole("button", { name: "Consultar" }).click();
  await expect(page).toHaveURL(/entrada=.*salida=/);

  const bloquea = config!.coincidencias.modo !== "permitir";
  await expect(
    page.getByText(bloquea ? "Estas fechas no se pueden solicitar" : "Hay días ocupados en estas fechas"),
  ).toBeVisible();

  // El calendario abre en el mes de la entrada y marca los días ocupados.
  await expect(page.locator(`[data-dia="${dia(61)}"]`)).toHaveAttribute("data-estado", "ocupado");
  await expect(page.getByRole("list", { name: "Leyenda" })).toContainText("Ocupado");

  // Fechas libres: se puede pasar a la solicitud con las fechas rellenas.
  await page.getByLabel("Entrada").fill(dia(70));
  await page.getByLabel("Salida").fill(dia(72));
  await page.getByRole("button", { name: "Consultar" }).click();
  await expect(page.getByText("Las fechas están libres")).toBeVisible();
  if (config!.solicitudPublicaHabilitada) {
    await page.getByRole("link", { name: "Solicitar estas fechas" }).click();
    await expect(page).toHaveURL(/\/solicitar\?entrada=/);
    await expect(page.getByLabel("Entrada")).toHaveValue(dia(70));
    await expect(page.getByLabel("Salida")).toHaveValue(dia(72));
  }
});

test("explica el 409 cuando la regla del campamento bloquea las fechas", async ({ page }) => {
  test.skip(!config!.solicitudPublicaHabilitada, "Solicitudes públicas desactivadas en la API");
  test.skip(config!.coincidencias.modo === "permitir", "Con la regla «permitir» las fechas ocupadas no se bloquean");
  const api = await apiComoAdmin();
  const reserva = await crearReservaApi(api, { nombreIglesia: `Iglesia Bloquea ${S}`, fechaInicio: dia(80), fechaFin: dia(83) });
  await api.post(`/reservaciones/${reserva.id}/aprobar`, { data: {} });
  await api.dispose();

  await page.goto(`/solicitar?entrada=${dia(81)}&salida=${dia(82)}`);
  await page.getByLabel("Nombre de la iglesia").fill(`Iglesia Choca ${S}`);
  await page.getByLabel("Persona de contacto").fill("Pastora");
  await page.getByLabel("Teléfono").fill("+53 5000 0002");
  if (config!.disponibilidadPublica) await expect(page.getByText("Estas fechas no se pueden solicitar")).toBeVisible();
  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  const alerta = page.getByRole("form", { name: "Solicitud de reserva" }).getByRole("alert");
  await expect(alerta).toContainText("Las fechas elegidas no están disponibles");
  // No se muestran datos de otras reservas.
  await expect(alerta).not.toContainText(`Iglesia Bloquea ${S}`);
});

test("las páginas del panel siguen pidiendo sesión", async ({ page }) => {
  await page.goto("/reservas");
  await expect(page).toHaveURL(/\/login/);
});
