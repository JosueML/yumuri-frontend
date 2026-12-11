import { ESTADO_SESION, apiComoAdmin, crearReservaApi, dia, expect, test } from "./utilidades";

/** Sufijo por ejecución: los nombres no se repiten entre ejecuciones con la misma base de datos. */
const S = Date.now().toString(36).slice(-5);

type Api = Awaited<ReturnType<typeof apiComoAdmin>>;

async function crearComidaApi(api: Api, nombre: string, precioActual: number) {
  const res = await api.post("/comidas", { data: { tipoMenu: "C", nombre, precioActual, activo: true } });
  expect(res.ok(), `crear comida: ${await res.text()}`).toBeTruthy();
  return (await res.json()) as { id: number; nombre: string; numeroItem: number };
}

/** Reserva con la comida como almuerzo el día de entrada. */
async function reservaConComida(api: Api, nombreIglesia: string, inicio: number, comidaId: number) {
  return crearReservaApi(api, {
    nombreIglesia,
    fechaInicio: dia(inicio),
    fechaFin: dia(inicio + 1),
    comidasAsignadas: [{ fecha: dia(inicio), tipoMenu: "C", ordenDia: 3, comidaId }],
  });
}

async function precioEnReserva(api: Api, reservaId: number) {
  const r = (await (await api.get(`/reservaciones/${reservaId}`)).json()) as { comidas: Array<{ precioPersona: number }> };
  return r.comidas[0].precioPersona;
}

test.describe("admin", () => {
  test.use({ storageState: ESTADO_SESION.admin });

  test("crea una comida validando el formulario y ve su historial de precios", async ({ page }) => {
    await page.goto("/comidas");
    await page.getByRole("link", { name: "Nueva comida" }).click();
    await expect(page).toHaveURL(/\/comidas\/nueva$/);

    await page.getByRole("button", { name: "Crear" }).click();
    await expect(page.getByText("Elige el tipo de menú.")).toBeVisible();
    await expect(page.getByText("Escribe el nombre.")).toBeVisible();

    await page.getByLabel("Tipo de menú").selectOption("M");
    await page.getByLabel("Nombre").fill(`Merienda creada ${S}`);
    await page.getByLabel("Precio por persona").fill("2.345");
    await page.getByRole("button", { name: "Crear" }).click();
    await expect(page.getByText(/como máximo 2 decimales/)).toBeVisible();

    await page.getByLabel("Precio por persona").fill("2,25");
    await page.getByRole("button", { name: "Crear" }).click();

    await expect(page).toHaveURL(/\/comidas\/\d+$/);
    await expect(page.getByRole("heading", { level: 1, name: `Merienda creada ${S}` })).toBeVisible();
    await expect(page.getByText("Merienda · $2.25 por persona")).toBeVisible();

    // Sin reservas que la usen, el cambio de precio se guarda directamente.
    await page.getByLabel("Precio por persona").fill("2.50");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByText("Cambios guardados.")).toBeVisible();
    const historial = page.getByRole("list", { name: "Cambios de precio" });
    await expect(historial.getByText("$2.50").first()).toBeVisible();
    await expect(historial.getByText("$2.25").first()).toBeVisible();

    // Aparece en el listado, en su grupo.
    await page.goto("/comidas");
    await expect(page.getByRole("link", { name: new RegExp(`Merienda creada ${S}`) })).toBeVisible();
  });

  test("al cambiar un precio en uso pide una decisión por reserva y la aplica", async ({ page }) => {
    const api = await apiComoAdmin();
    const comida = await crearComidaApi(api, `Cena precio ${S}`, 4);
    const a = await reservaConComida(api, `Iglesia Precio A ${S}`, 300, comida.id);
    const b = await reservaConComida(api, `Iglesia Precio B ${S}`, 310, comida.id);

    await page.goto(`/comidas/${comida.id}`);
    await page.getByLabel("Precio por persona").fill("6");
    await page.getByRole("button", { name: "Guardar cambios" }).click();

    const dialogo = page.getByRole("dialog", { name: "Este cambio de precio afecta a reservas" });
    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByText(/pasa de \$4\.00 a \$6\.00/)).toBeVisible();
    const guardar = dialogo.getByRole("button", { name: "Guardar con estas decisiones" });
    await expect(guardar).toBeDisabled();
    await expect(dialogo.getByText("Falta decidir 2 reservas.")).toBeVisible();

    // Precio nuevo para todas y luego B mantiene el anterior.
    await dialogo.getByRole("radiogroup", { name: "Aplicar a todas" }).getByText(/Nuevo/).click();
    await dialogo
      .getByRole("radiogroup", { name: `Reserva #${b.id} Iglesia Precio B ${S}` })
      .getByText(/Mantener/)
      .click();
    await expect(dialogo.getByText("1 con precio nuevo · 1 mantiene el anterior")).toBeVisible();
    await guardar.click();

    await expect(dialogo).toBeHidden();
    await expect(page.getByText("Cambios guardados.")).toBeVisible();
    await expect(page.getByText(/\$6\.00 por persona/)).toBeVisible();

    expect(await precioEnReserva(api, a.id)).toBe(6);
    expect(await precioEnReserva(api, b.id)).toBe(4);
    await api.dispose();
  });

  test("si aparece otra reserva afectada mientras se decide, explica el cambio y vuelve a preguntar", async ({ page }) => {
    const api = await apiComoAdmin();
    const comida = await crearComidaApi(api, `Cena carrera ${S}`, 5);
    const a = await reservaConComida(api, `Iglesia Carrera A ${S}`, 320, comida.id);

    await page.goto(`/comidas/${comida.id}`);
    await page.getByLabel("Precio por persona").fill("7");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    const dialogo = page.getByRole("dialog", { name: "Este cambio de precio afecta a reservas" });
    await dialogo.getByRole("radiogroup", { name: `Reserva #${a.id} Iglesia Carrera A ${S}` }).getByText(/Mantener/).click();

    // Otra persona crea una reserva con esta comida antes de guardar.
    const b = await reservaConComida(api, `Iglesia Carrera B ${S}`, 330, comida.id);
    await dialogo.getByRole("button", { name: "Guardar con estas decisiones" }).click();

    await expect(dialogo.getByText(/cambiaron las reservas afectadas/)).toBeVisible();
    const grupoB = dialogo.getByRole("radiogroup", { name: `Reserva #${b.id} Iglesia Carrera B ${S}` });
    await expect(grupoB).toBeVisible();
    // La decisión ya tomada para A se conserva.
    await expect(
      dialogo.getByRole("radiogroup", { name: `Reserva #${a.id} Iglesia Carrera A ${S}` }).getByRole("radio", { name: "Mantener anterior" }),
    ).toBeChecked();
    await grupoB.getByText(/Nuevo/).click();
    await dialogo.getByRole("button", { name: "Guardar con estas decisiones" }).click();
    await expect(page.getByText("Cambios guardados.")).toBeVisible();

    expect(await precioEnReserva(api, a.id)).toBe(5);
    expect(await precioEnReserva(api, b.id)).toBe(7);
    await api.dispose();
  });

  test("gestiona habitaciones: crear, editar y eliminar, con el bloqueo si está en uso", async ({ page }) => {
    await page.goto("/habitaciones/nueva");
    await page.getByLabel("Nombre").fill(`Cabaña nueva ${S}`);
    await page.getByLabel("Capacidad máxima").fill("0");
    await page.getByLabel("Precio por noche").fill("25");
    await page.getByRole("button", { name: "Crear" }).click();
    await expect(page.getByText(/número entero mayor que 0/)).toBeVisible();
    await page.getByLabel("Capacidad máxima").fill("30");
    await page.getByRole("checkbox", { name: "Aire acondicionado" }).check();
    await page.getByRole("button", { name: "Crear" }).click();

    await expect(page).toHaveURL(/\/habitaciones\/\d+$/);
    const id = Number(page.url().split("/").pop());
    await expect(page.getByText("30 personas · con aire acondicionado · $25.00 por noche")).toBeVisible();

    await page.getByLabel("Capacidad máxima").fill("32");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByText("Cambios guardados.")).toBeVisible();
    await expect(page.getByText(/32 personas/)).toBeVisible();

    // En uso por una reserva abierta: la API lo impide y se muestra su mensaje.
    const api = await apiComoAdmin();
    const r = await crearReservaApi(api, {
      nombreIglesia: `Iglesia Habitación ${S}`,
      fechaInicio: dia(340),
      fechaFin: dia(341),
      habitacionesIds: [id],
    });
    await page.getByRole("button", { name: "Eliminar" }).click();
    const confirmar = page.getByRole("dialog", { name: "¿Eliminar la habitación?" });
    await confirmar.getByRole("button", { name: "Eliminar" }).click();
    await expect(confirmar.getByRole("alert")).toContainText("está en uso");

    // Al cancelar la reserva ya se puede eliminar.
    await api.post(`/reservaciones/${r.id}/cancelar`, { data: { motivo: "Prueba e2e" } });
    await api.dispose();
    await confirmar.getByRole("button", { name: "Eliminar" }).click();
    await expect(page).toHaveURL(/\/habitaciones$/);
    await expect(page.getByText(`Cabaña nueva ${S}`)).toHaveCount(0);
  });
});

test.describe("viewer", () => {
  test.use({ storageState: ESTADO_SESION.viewer });

  test("consulta el catálogo sin poder modificarlo", async ({ page }) => {
    const api = await apiComoAdmin();
    const comida = await crearComidaApi(api, `Cena consulta ${S}`, 3);
    await api.dispose();

    await page.goto("/comidas");
    await expect(page.getByRole("heading", { level: 1, name: "Comidas" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Nueva comida" })).toHaveCount(0);

    await page.goto(`/comidas/${comida.id}`);
    await expect(page.getByRole("heading", { name: "Historial de precios" })).toBeVisible();
    await expect(page.getByRole("term").filter({ hasText: "Precio por persona" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Guardar cambios" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Eliminar" })).toHaveCount(0);

    for (const ruta of ["/comidas/nueva", "/habitaciones/nueva"]) {
      await page.goto(ruta);
      await expect(page).toHaveURL(/\/403$/);
    }
  });
});
