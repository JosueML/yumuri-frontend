import { ADMIN, ESTADO_SESION, expect, test } from "./utilidades";

/** Sufijo por ejecución: los emails eliminados no se pueden reutilizar. */
const S = Date.now().toString(36);

test.describe("admin", () => {
  test.use({ storageState: ESTADO_SESION.admin });

  test("gestiona usuarios con los mensajes de la API", async ({ page }) => {
    const email = `coordinadora-${S}@yumuri.test`;
    await page.goto("/usuarios");
    await page.getByRole("link", { name: "Nuevo usuario" }).click();

    await page.getByRole("button", { name: "Crear usuario" }).click();
    await expect(page.getByText("Escribe el email.")).toBeVisible();
    await expect(page.getByText("Elige el rol.")).toBeVisible();

    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Nombre").fill("Coordinadora E2E");
    await page.getByRole("radio", { name: /Personal/ }).check();
    await page.getByLabel(/^Contraseña/).fill("clave-e2e-123");
    await page.getByLabel("Repite la contraseña").fill("otra-clave");
    await page.getByRole("button", { name: "Crear usuario" }).click();
    await expect(page.getByText("Las contraseñas no coinciden.")).toBeVisible();
    await page.getByLabel("Repite la contraseña").fill("clave-e2e-123");
    await page.getByRole("button", { name: "Crear usuario" }).click();

    await expect(page).toHaveURL(/\/usuarios\/\d+$/);
    const id = Number(page.url().split("/").pop());
    await expect(page.getByRole("heading", { level: 1, name: "Coordinadora E2E" })).toBeVisible();

    // Cambiar el rol queda en su historial.
    await page.getByRole("radio", { name: /Consulta/ }).check();
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByText("Cambios guardados.")).toBeVisible();
    await expect(page.getByRole("main").getByText("Personal → Consulta")).toBeVisible();

    // En el listado, filtrado por rol.
    await page.goto("/usuarios?rol=viewer");
    await expect(page.getByRole("link", { name: /Coordinadora E2E/ })).toBeVisible();

    // Un email repetido: la API responde 409 y se muestra su mensaje.
    await page.goto("/usuarios/nuevo");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("radio", { name: /Consulta/ }).check();
    await page.getByLabel(/^Contraseña/).fill("clave-e2e-123");
    await page.getByLabel("Repite la contraseña").fill("clave-e2e-123");
    await page.getByRole("button", { name: "Crear usuario" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(`Ya existe un usuario con el email ${email}`);

    // Eliminar y comprobar que el email ya no se puede reutilizar.
    await page.goto(`/usuarios/${id}`);
    await page.getByRole("button", { name: "Eliminar" }).click();
    const dialogo = page.getByRole("dialog", { name: "¿Eliminar el usuario?" });
    await dialogo.getByRole("button", { name: "Eliminar" }).click();
    await expect(page).toHaveURL(/\/usuarios$/);
    await expect(page.getByRole("link", { name: /Coordinadora E2E/ })).toHaveCount(0);

    await page.goto("/usuarios/nuevo");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("radio", { name: /Consulta/ }).check();
    await page.getByLabel(/^Contraseña/).fill("clave-e2e-123");
    await page.getByLabel("Repite la contraseña").fill("clave-e2e-123");
    await page.getByRole("button", { name: "Crear usuario" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("pertenece a un usuario eliminado");
  });

  test("no puede eliminarse a sí mismo", async ({ page }) => {
    await page.goto("/usuarios");
    await page.getByRole("link", { name: /Tú/ }).click();
    await expect(page.getByText("Este es tu usuario. No puedes eliminarlo")).toBeVisible();
    await expect(page.getByRole("button", { name: "Eliminar" })).toHaveCount(0);
    await expect(page.getByLabel("Email")).toHaveValue(ADMIN.email);
  });

  test("filtra el historial general por entidad, número y acción", async ({ page }) => {
    await page.goto("/historial");
    await expect(page.getByRole("heading", { level: 1, name: "Historial de cambios" })).toBeVisible();

    await page.getByLabel("Entidad").selectOption("usuario");
    await page.getByRole("button", { name: "Filtrar" }).click();
    await expect(page).toHaveURL(/entidad=usuario/);
    const lista = page.getByRole("main").locator("ol").first();
    await expect(lista.getByText(/Usuario #\d+/).first()).toBeVisible();
    await expect(lista.getByText(/Reserva #\d+/)).toHaveCount(0);

    // Número sin entidad: se explica que hace falta la entidad.
    await page.goto("/historial?id=1");
    await expect(page.getByText("Para buscar por número elige también la entidad")).toBeVisible();

    // Un elemento concreto que no existe: estado vacío.
    await page.goto("/historial?entidad=comida&id=999999");
    await expect(page.getByRole("heading", { name: "No hay cambios con estos filtros" })).toBeVisible();

    await page.goto("/historial?accion=crear");
    await expect(page.getByLabel("Acción")).toHaveValue("crear");
    const recientes = page.getByRole("main").locator("ol").first();
    await expect(recientes.getByText(/^Creación/).first()).toBeVisible();
    await expect(recientes.getByText(/^(Eliminación|Cambio)/)).toHaveCount(0);
  });

  test("consulta la auditoría y la filtra", async ({ page }) => {
    await page.goto("/auditoria");
    await expect(page.getByRole("heading", { level: 1, name: "Auditoría" })).toBeVisible();
    await expect(page.getByText(/\d+ registros?/).first()).toBeVisible();

    await page.getByRole("link", { name: "Consultas" }).click();
    await expect(page).toHaveURL(/tipo=GET/);
    await expect(page.getByText(/Consultó/).first()).toBeVisible();
    await expect(page.getByRole("main").locator("li").filter({ hasText: /^POST/ })).toHaveCount(0);

    await page.getByRole("searchbox", { name: "Buscar" }).fill(ADMIN.email);
    await page.getByRole("button", { name: "Buscar" }).click();
    await expect(page).toHaveURL(/tipo=GET&q=/);
    await expect(page.getByText(ADMIN.email).first()).toBeVisible();

    await page.getByRole("searchbox", { name: "Buscar" }).fill("nadie-hace-esto-xyz");
    await page.getByRole("button", { name: "Buscar" }).click();
    await expect(page.getByRole("heading", { name: "Ningún registro coincide" })).toBeVisible();
  });
});
