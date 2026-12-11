import { ADMIN, ESTADO_SESION, apiComoAdmin, asegurarUsuario, expect, iniciarSesion, test } from "./utilidades";

test.describe("sin sesión", () => {
  test("redirige al login, rechaza credenciales malas y vuelve a la página pedida", async ({ page }) => {
    await page.goto("/reservas");
    await expect(page).toHaveURL(/\/login\?next=%2Freservas$/);

    await page.getByLabel("Email").fill(ADMIN.email);
    await page.getByLabel("Contraseña").fill("no-es-la-clave");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText("Email o contraseña incorrectos.");

    await page.getByLabel("Contraseña").fill(ADMIN.password);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/reservas$/);
    await expect(page.getByRole("heading", { level: 1, name: "Reservas" })).toBeVisible();
  });

  test("valida el formulario antes de llamar a la API", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByText("Escribe tu email")).toBeVisible();
    await expect(page.getByText("Escribe tu contraseña")).toBeVisible();
  });

  test("con un token inválido cierra la sesión y explica el motivo", async ({ page, context }) => {
    await context.addCookies([
      { name: "yumuri_sesion", value: "token-caducado", url: "http://localhost:3001" },
    ]);
    await page.goto("/");
    await expect(page).toHaveURL(/\/login\?motivo=expirada/);
    await expect(page.getByText("Tu sesión ha caducado")).toBeVisible();
    expect((await context.cookies()).find((c) => c.name === "yumuri_sesion")).toBeUndefined();
  });

  test("la cookie de sesión es httpOnly y sameSite=lax", async ({ page, context }) => {
    await iniciarSesion(page, ADMIN.email, ADMIN.password);
    await expect(page.getByRole("heading", { level: 1, name: /^Hola,/ })).toBeVisible();
    const cookie = (await context.cookies()).find((c) => c.name === "yumuri_sesion");
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.sameSite).toBe("Lax");
    // El token no es accesible desde JavaScript.
    expect(await page.evaluate(() => document.cookie)).not.toContain("yumuri_sesion");
  });
});

test.describe("admin", () => {
  test.use({ storageState: ESTADO_SESION.admin });

  test("ve todas las secciones del menú", async ({ page }) => {
    await page.goto("/");
    const menu = page.getByRole("navigation", { name: "Principal" });
    for (const enlace of ["Reservas", "Nueva reserva", "Calendario", "Comidas", "Habitaciones", "Usuarios", "Historial", "Auditoría"]) {
      await expect(menu.getByRole("link", { name: enlace })).toBeVisible();
    }
  });

  test("una ruta inexistente muestra la página 404", async ({ page }) => {
    const respuesta = await page.goto("/no-existe");
    expect(respuesta?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Página no encontrada" })).toBeVisible();
  });
});

test.describe("viewer", () => {
  test.use({ storageState: ESTADO_SESION.viewer });

  test("no ve las secciones de gestión ni de administración", async ({ page }) => {
    await page.goto("/");
    const menu = page.getByRole("navigation", { name: "Principal" });
    await expect(menu.getByRole("link", { name: "Reservas" })).toBeVisible();
    await expect(menu.getByRole("link", { name: "Nueva reserva" })).toHaveCount(0);
    await expect(menu.getByRole("link", { name: "Usuarios" })).toHaveCount(0);
  });

  test("las rutas protegidas responden con la página 403 aunque se escriba la URL", async ({ page }) => {
    for (const ruta of ["/usuarios", "/auditoria", "/reservas/nueva"]) {
      await page.goto(ruta);
      await expect(page).toHaveURL(/\/403$/);
      await expect(page.getByRole("heading", { name: "No tienes permiso para ver esta página" })).toBeVisible();
    }
  });
});

test.describe("staff", () => {
  test.use({ storageState: ESTADO_SESION.staff });

  test("no puede entrar en administración", async ({ page }) => {
    await page.goto("/historial");
    await expect(page).toHaveURL(/\/403$/);
  });
});

test("cerrar sesión borra la cookie y protege de nuevo el panel", async ({ page }) => {
  await iniciarSesion(page, ADMIN.email, ADMIN.password);
  await expect(page.getByRole("heading", { level: 1, name: /^Hola,/ })).toBeVisible();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/login\?motivo=salida/);
  await expect(page.getByText("Has cerrado la sesión.")).toBeVisible();
  await page.goto("/perfil");
  await expect(page).toHaveURL(/\/login\?next=%2Fperfil$/);
});

test("Mi perfil permite cambiar la contraseña", async ({ page }) => {
  const usuario = { email: `perfil-${Date.now()}@yumuri.test`, password: "perfil-original-1", nombre: "Perfil E2E" };
  await asegurarUsuario({ ...usuario, rol: "viewer" });

  await iniciarSesion(page, usuario.email, usuario.password);
  await expect(page.getByRole("heading", { level: 1, name: "Hola, Perfil E2E" })).toBeVisible();
  await page.getByRole("link", { name: /Mi perfil/ }).first().click();
  await expect(page.getByText(usuario.email)).toBeVisible();

  // Error de la API: la contraseña actual no es correcta.
  await page.getByLabel("Contraseña actual").fill("no-es-la-actual");
  await page.getByLabel("Nueva contraseña", { exact: true }).fill("perfil-nueva-12");
  await page.getByLabel("Repite la nueva contraseña").fill("perfil-nueva-12");
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("La contraseña actual no es correcta");

  await page.getByLabel("Contraseña actual").fill(usuario.password);
  await page.getByLabel("Nueva contraseña", { exact: true }).fill("perfil-nueva-12");
  await page.getByLabel("Repite la nueva contraseña").fill("perfil-nueva-12");
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByText("Contraseña actualizada.")).toBeVisible();

  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/login\?motivo=salida/);
  await iniciarSesion(page, usuario.email, "perfil-nueva-12");
  await expect(page.getByRole("heading", { level: 1, name: "Hola, Perfil E2E" })).toBeVisible();

  // Limpieza para poder repetir el test.
  const api = await apiComoAdmin();
  const usuarios = (await (await api.get("/usuarios")).json()) as Array<{ id: number; email: string }>;
  const creado = usuarios.find((u) => u.email === usuario.email);
  if (creado) await api.delete(`/usuarios/${creado.id}`);
  await api.dispose();
});
