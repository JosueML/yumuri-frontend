import { test as base, expect, request, type Page } from "@playwright/test";

export const API_URL = process.env.API_URL ?? "http://localhost:3000";
export const ADMIN = {
  email: process.env.E2E_ADMIN_EMAIL ?? "admin@yumuri.test",
  password: process.env.E2E_ADMIN_PASSWORD ?? "admin-e2e-12345",
};
export const STAFF = { email: "staff@yumuri.test", password: "staff-e2e-12345", nombre: "Personal E2E" };
export const VIEWER = { email: "viewer@yumuri.test", password: "viewer-e2e-12345", nombre: "Consulta E2E" };

export const ESTADO_SESION = {
  admin: "e2e/.auth/admin.json",
  staff: "e2e/.auth/staff.json",
  viewer: "e2e/.auth/viewer.json",
} as const;

/**
 * La API limita a 5 logins y 100 peticiones por minuto por IP. Cada test usa
 * una IP distinta en X-Forwarded-For: Next la reenvía a la API
 * (FORWARD_CLIENT_IP=1) y la API la respeta (TRUST_PROXY=1).
 */
let contador = 0;
export function ipUnica(): string {
  contador += 1;
  const base = (process.pid % 200) + 1;
  return `10.${base}.${Math.floor(contador / 250)}.${(contador % 250) + 1}`;
}

export const test = base.extend({
  extraHTTPHeaders: async ({}, usar) => {
    await usar({ "X-Forwarded-For": ipUnica() });
  },
});

export { expect };

/** Cliente directo a la API como admin, para preparar datos. */
export async function apiComoAdmin() {
  const ip = ipUnica();
  const ctx = await request.newContext({
    baseURL: API_URL,
    extraHTTPHeaders: { "X-Forwarded-For": ip },
  });
  const login = await ctx.post("/auth/login", { data: ADMIN });
  expect(login.ok(), `login admin en la API: ${login.status()}`).toBeTruthy();
  const { access_token } = (await login.json()) as { access_token: string };
  await ctx.dispose();
  return request.newContext({
    baseURL: API_URL,
    extraHTTPHeaders: {
      "X-Forwarded-For": ip,
      Authorization: `Bearer ${access_token}`,
    },
  });
}

/** Crea un usuario si no existe (por email). */
export async function asegurarUsuario(datos: {
  email: string;
  password: string;
  nombre?: string;
  rol: "admin" | "staff" | "viewer";
}) {
  const api = await apiComoAdmin();
  const usuarios = (await (await api.get("/usuarios")).json()) as Array<{ id: number; email: string }>;
  const existente = usuarios.find((u) => u.email === datos.email);
  if (existente) {
    await api.patch(`/usuarios/${existente.id}`, { data: { password: datos.password, rol: datos.rol } });
  } else {
    const res = await api.post("/usuarios", { data: datos });
    expect(res.ok(), `crear usuario ${datos.email}: ${await res.text()}`).toBeTruthy();
  }
  await api.dispose();
}

export async function iniciarSesion(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}
