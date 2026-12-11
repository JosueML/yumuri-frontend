import { defineConfig, devices } from "@playwright/test";

/**
 * Pruebas e2e contra el backend real. Antes de lanzarlas la API debe estar
 * escuchando en API_URL (por defecto http://localhost:3000) con el admin de
 * pruebas de E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD. Ver README.md.
 *
 * Playwright arranca Next en el puerto 3001 (`next start`, así que antes hay
 * que ejecutar `pnpm build`) salvo que ya haya un servidor en ese puerto.
 */
const PUERTO = Number(process.env.E2E_PORT ?? 3001);
const BASE_URL = `http://localhost:${PUERTO}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  // Un solo worker: los tests comparten la base de datos de la API.
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: BASE_URL,
    locale: "es-ES",
    timezoneId: "America/Havana",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "preparar", testMatch: /.*\.setup\.ts/ },
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["preparar"],
    },
  ],
  webServer: {
    command: `pnpm exec next start -p ${PUERTO}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      API_URL: process.env.API_URL ?? "http://localhost:3000",
      FORWARD_CLIENT_IP: process.env.FORWARD_CLIENT_IP ?? "1",
    },
  },
});
