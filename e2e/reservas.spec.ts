import {
  ESTADO_SESION,
  apiComoAdmin,
  asegurarCatalogo,
  crearReservaApi,
  dia,
  expect,
  hoyCampamento,
  test,
} from "./utilidades";

test.beforeAll(async () => {
  await asegurarCatalogo();
});

/** Sufijo por ejecución: los nombres no se repiten entre ejecuciones con la misma base de datos. */
const S = Date.now().toString(36).slice(-5);

const dinero = (n: number) => new Intl.NumberFormat("es-US", { style: "currency", currency: "USD" }).format(n);

test.describe("staff", () => {
  test.use({ storageState: ESTADO_SESION.staff });

  test("crea una reserva con habitaciones y plan de comidas validado", async ({ page }) => {
    const inicio = dia(0);
    const fin = dia(2);
    await page.goto("/reservas/nueva");

    // Validación en el cliente antes de llamar a la API.
    await page.getByRole("button", { name: "Crear solicitud" }).click();
    await expect(page.getByText("Revisa los campos marcados")).toBeVisible();
    await expect(page.getByText("Escribe el nombre de la iglesia")).toBeVisible();

    await page.getByLabel("Nombre de la iglesia").fill(`Iglesia E2E Creada ${S}`);
    await page.getByLabel("Persona de contacto").fill("Pastora Marta");
    await page.getByLabel("Teléfono").fill("+53 5111 2222");
    await page.getByLabel("Entrada").fill(inicio);
    await page.getByLabel("Salida").fill(dia(3));
    await page.getByRole("spinbutton", { name: "Personas" }).fill("100");

    await page.getByRole("checkbox", { name: /Cabaña E2E A/ }).check();

    // Desayuno los cuatro días (entrada y salida incluidas) y un almuerzo el último día.
    await page.getByText("Rellenar un turno en todos los días").click();
    await page.getByLabel("Desayuno en todos los días").selectOption({ label: "Desayuno E2E" });
    await page.getByLabel(`Almuerzo del ${dia(3)}`).selectOption({ label: "Almuerzo E2E · $5.00" });

    // Al acortar la estancia se quitan las comidas que quedan fuera.
    await page.getByLabel("Salida").fill(fin);
    await expect(page.getByText(/Se quitaron 2 comidas que quedaban fuera/)).toBeVisible();

    // 2 noches × 20 + 3 desayunos × 3 × 100 personas = 40 + 900
    await expect(page.getByText(dinero(940)).first()).toBeVisible();
    await page.getByRole("button", { name: "Crear solicitud" }).click();

    await expect(page).toHaveURL(/\/reservas\/\d+$/);
    await expect(page.getByRole("heading", { level: 1, name: `Iglesia E2E Creada ${S}` })).toBeVisible();
    await expect(page.getByText("Pendiente").first()).toBeVisible();
    await expect(page.getByTestId("total-reserva")).toHaveText(dinero(940));
    await expect(page.getByRole("cell", { name: /Cabaña E2E A/ })).toBeVisible();
    const plan = page.getByRole("heading", { name: "Plan de comidas" }).locator("xpath=ancestor::section");
    await expect(plan.getByText("Desayuno E2E")).toHaveCount(3);
    // Staff ve el historial de la reserva.
    await expect(page.getByRole("heading", { name: "Historial" })).toBeVisible();

    // Editar: más personas recalcula el total.
    await page.getByRole("link", { name: "Editar" }).click();
    await page.getByRole("spinbutton", { name: "Personas" }).fill("120");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page).toHaveURL(/\/reservas\/\d+$/);
    await expect(page.getByTestId("total-reserva")).toHaveText(dinero(40 + 3 * 3 * 120));
  });

  test("aprueba eligiendo qué pendientes rechazar y explica el 409 de fechas ocupadas", async ({ page }) => {
    const api = await apiComoAdmin();
    const a = await crearReservaApi(api, { nombreIglesia: `Iglesia E2E Aprobar ${S}`, fechaInicio: dia(10), fechaFin: dia(13) });
    const b = await crearReservaApi(api, { nombreIglesia: `Iglesia E2E Rechazar ${S}`, fechaInicio: dia(11), fechaFin: dia(12) });
    const c = await crearReservaApi(api, { nombreIglesia: `Iglesia E2E Bloqueada ${S}`, fechaInicio: dia(12), fechaFin: dia(15) });
    await api.dispose();

    await page.goto(`/reservas/${a.id}`);
    await expect(page.getByText("Se cruza con 2 solicitudes")).toBeVisible();
    await page.getByRole("button", { name: "Aprobar" }).click();

    const dialogo = page.getByRole("dialog", { name: "Aprobar reserva" });
    await expect(dialogo.getByText("Solicitudes pendientes que se cruzan (2)")).toBeVisible();
    await dialogo.getByRole("checkbox", { name: `Rechazar #${b.id} Iglesia E2E Rechazar ${S}` }).check();
    // Sin motivo no se puede rechazar.
    await expect(dialogo.getByRole("button", { name: "Aprobar y rechazar 1" })).toBeDisabled();
    await dialogo.getByLabel("Motivo del rechazo").fill("Fechas asignadas a otra iglesia");
    await dialogo.getByRole("button", { name: "Aprobar y rechazar 1" }).click();

    const hecho = page.getByRole("dialog", { name: "Reserva aprobada" });
    await expect(hecho.getByText(`Se rechazaron las solicitudes #${b.id}.`)).toBeVisible();
    await expect(hecho.getByText("Quedan pendientes y bloqueadas:")).toBeVisible();
    await expect(hecho.getByRole("link", { name: `#${c.id} Iglesia E2E Bloqueada ${S}` })).toBeVisible();
    await hecho.getByRole("button", { name: "Cerrar" }).first().click();
    await expect(page.getByText("Aprobada").first()).toBeVisible();
    await expect(page.getByText("Solicitudes bloqueadas por esta reserva")).toBeVisible();

    // La rechazada muestra el motivo.
    await page.goto(`/reservas/${b.id}`);
    await expect(page.getByText("Fechas asignadas a otra iglesia").first()).toBeVisible();

    // Aprobar la bloqueada: aviso previo y explicación del 409.
    await page.goto(`/reservas/${c.id}`);
    await expect(page.getByText("Las fechas ya están ocupadas")).toBeVisible();
    await page.getByRole("button", { name: "Aprobar" }).click();
    const otro = page.getByRole("dialog", { name: "Aprobar reserva" });
    await expect(otro.getByText("Otra reserva aprobada ocupa estas fechas")).toBeVisible();
    await otro.getByRole("button", { name: "Aprobar", exact: true }).click();
    await expect(otro.getByText(`Las fechas ya están ocupadas por la reserva ${a.id}`)).toBeVisible();
    await expect(otro.getByText("Solo puede haber una reserva aprobada por fecha")).toBeVisible();
  });

  test("rechaza y cancela con motivo, y los filtros del listado los encuentran", async ({ page }) => {
    const api = await apiComoAdmin();
    const r = await crearReservaApi(api, { nombreIglesia: `Iglesia E2E Motivo R ${S}`, fechaInicio: dia(20), fechaFin: dia(21) });
    const c = await crearReservaApi(api, { nombreIglesia: `Iglesia E2E Motivo C ${S}`, fechaInicio: dia(22), fechaFin: dia(23) });
    await api.dispose();

    await page.goto(`/reservas/${r.id}`);
    await page.getByRole("button", { name: "Rechazar" }).click();
    const rechazo = page.getByRole("dialog", { name: "Rechazar solicitud" });
    await expect(rechazo.getByRole("button", { name: "Rechazar" })).toBeDisabled();
    await rechazo.getByLabel("Motivo del rechazo").fill("No hay personal esas fechas");
    await rechazo.getByRole("button", { name: "Rechazar" }).click();
    await expect(page.getByText("Motivo (rechazo)")).toBeVisible();
    await expect(page.getByText("No hay personal esas fechas").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Aprobar" })).toHaveCount(0);

    await page.goto(`/reservas/${c.id}`);
    await page.getByRole("button", { name: "Cancelar reserva" }).click();
    const cancelacion = page.getByRole("dialog", { name: "Cancelar reserva" });
    await cancelacion.getByLabel("Motivo de la cancelación").fill("La iglesia cambió de planes");
    await cancelacion.getByRole("button", { name: "Cancelar reserva" }).click();
    await expect(page.getByText("Motivo (cancelación)")).toBeVisible();

    await page.goto(`/reservas?estado=R&q=${encodeURIComponent(`E2E Motivo R ${S}`)}`);
    await expect(page.getByRole("link", { name: `Iglesia E2E Motivo R ${S}` })).toBeVisible();
    await expect(page.getByRole("link", { name: `Iglesia E2E Motivo C ${S}` })).toHaveCount(0);

    await page.goto("/reservas");
    await page.getByRole("group", { name: "Estado" }).getByText("Cancelada").click();
    await page.getByLabel("Buscar").fill(`motivo c ${S}`);
    await page.getByRole("button", { name: "Filtrar" }).click();
    await expect(page).toHaveURL(/estado=C/);
    await expect(page.getByRole("link", { name: `Iglesia E2E Motivo C ${S}` })).toBeVisible();
    await expect(page.getByRole("link", { name: `Iglesia E2E Motivo R ${S}` })).toHaveCount(0);

    await page.goto(`/reservas?q=no-existe-ninguna-${Date.now()}`);
    await expect(page.getByText("Ninguna reserva coincide con los filtros")).toBeVisible();
  });

  test("finaliza una reserva aprobada ya iniciada", async ({ page }) => {
    const api = await apiComoAdmin();
    const hoy = hoyCampamento();
    const manana = new Date(Date.parse(`${hoy}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    const r = await crearReservaApi(api, { nombreIglesia: `Iglesia E2E Finalizar ${S}`, fechaInicio: hoy, fechaFin: manana });
    const aprobacion = await api.post(`/reservaciones/${r.id}/aprobar`, { data: {} });
    await api.dispose();
    test.skip(aprobacion.status() === 409, "Hoy ya está ocupado por una reserva aprobada de otra ejecución");

    await page.goto(`/reservas/${r.id}`);
    await page.getByRole("button", { name: "Finalizar" }).click();
    await page.getByRole("dialog", { name: "Finalizar reserva" }).getByRole("button", { name: "Finalizar" }).click();
    await expect(page.getByText("Finalizada").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Editar" })).toHaveCount(0);
  });

  test("el calendario diferencia aprobadas de pendientes", async ({ page }) => {
    const api = await apiComoAdmin();
    const aprobada = await crearReservaApi(api, { nombreIglesia: `Iglesia E2E Calendario A ${S}`, fechaInicio: dia(40), fechaFin: dia(42) });
    await api.post(`/reservaciones/${aprobada.id}/aprobar`, { data: {} });
    await crearReservaApi(api, { nombreIglesia: `Iglesia E2E Calendario P ${S}`, fechaInicio: dia(40), fechaFin: dia(41) });
    await api.dispose();

    await page.goto(`/calendario?mes=${dia(40).slice(0, 7)}`);
    const lista = page.getByRole("heading", { name: /^Reservas de / }).locator("xpath=ancestor::section");
    await expect(lista.getByRole("link", { name: new RegExp(`Iglesia E2E Calendario A ${S}.*Aprobada`) })).toBeVisible();
    await expect(lista.getByRole("link", { name: new RegExp(`Iglesia E2E Calendario P ${S}.*Pendiente`) })).toBeVisible();
    await expect(page.getByRole("table").getByRole("link", { name: new RegExp(`Iglesia E2E Calendario A ${S} \\(Aprobada\\)`) }).first()).toBeVisible();
    await expect(page.getByRole("table").getByRole("link", { name: new RegExp(`Iglesia E2E Calendario P ${S} \\(Pendiente\\)`) }).first()).toBeVisible();
  });
});

test.describe("viewer", () => {
  test.use({ storageState: ESTADO_SESION.viewer });

  test("consulta una reserva sin acciones ni historial", async ({ page }) => {
    const api = await apiComoAdmin();
    const r = await crearReservaApi(api, { nombreIglesia: `Iglesia E2E Consulta ${S}`, fechaInicio: dia(30), fechaFin: dia(31) });
    await api.dispose();

    await page.goto(`/reservas/${r.id}`);
    await expect(page.getByRole("heading", { level: 1, name: `Iglesia E2E Consulta ${S}` })).toBeVisible();
    await expect(page.getByRole("button", { name: "Aprobar" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Editar" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Historial" })).toHaveCount(0);
    await page.goto(`/reservas/${r.id}/editar`);
    await expect(page).toHaveURL(/\/403$/);
  });
});
