import { ADMIN, ESTADO_SESION, STAFF, VIEWER, asegurarUsuario, expect, iniciarSesion, test } from "./utilidades";

/** Crea los usuarios de prueba y guarda una sesión por rol para reutilizarla. */
test("preparar usuarios y sesiones", async ({ browser }) => {
  await asegurarUsuario({ ...STAFF, rol: "staff" });
  await asegurarUsuario({ ...VIEWER, rol: "viewer" });

  const credenciales = { admin: ADMIN, staff: STAFF, viewer: VIEWER };
  for (const [rol, { email, password }] of Object.entries(credenciales)) {
    const contexto = await browser.newContext({
      extraHTTPHeaders: { "X-Forwarded-For": `10.250.0.${Object.keys(credenciales).indexOf(rol) + 1}` },
    });
    const page = await contexto.newPage();
    await iniciarSesion(page, email, password);
    await expect(page.getByRole("heading", { level: 1, name: /^Hola,/ })).toBeVisible();
    await contexto.storageState({ path: ESTADO_SESION[rol as keyof typeof ESTADO_SESION] });
    await contexto.close();
  }
});
