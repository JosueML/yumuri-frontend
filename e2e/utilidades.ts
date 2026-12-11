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

/* ---------------------------------------------------------------- datos */

type Api = Awaited<ReturnType<typeof apiComoAdmin>>;

export interface Catalogo {
  habitaciones: Array<{ id: number; nombre: string; precioActual: number }>;
  comidas: Record<"D" | "M" | "C", { id: number; nombre: string; precioActual: number }>;
}

/** Crea (si faltan) dos habitaciones y una comida de cada tipo para los tests. */
export async function asegurarCatalogo(): Promise<Catalogo> {
  const api = await apiComoAdmin();
  const habitaciones = (await (await api.get("/habitaciones")).json()) as Catalogo["habitaciones"] & Array<{ activo: boolean }>;
  const quiero = [
    { nombre: "Cabaña E2E A", capacidadMax: 40, precioActual: 20, aireAcondicionado: true },
    { nombre: "Cabaña E2E B", capacidadMax: 50, precioActual: 15 },
  ];
  const resultadoHab: Catalogo["habitaciones"] = [];
  for (const h of quiero) {
    let existente = habitaciones.find((x) => x.nombre === h.nombre);
    if (!existente) existente = await (await api.post("/habitaciones", { data: { ...h, activo: true } })).json();
    resultadoHab.push(existente!);
  }
  const comidas = (await (await api.get("/comidas")).json()) as Array<{ id: number; nombre: string; tipoMenu: "D" | "M" | "C"; precioActual: number }>;
  const quieroComidas = [
    { tipoMenu: "D" as const, nombre: "Desayuno E2E", precioActual: 3 },
    { tipoMenu: "M" as const, nombre: "Merienda E2E", precioActual: 1.5 },
    { tipoMenu: "C" as const, nombre: "Almuerzo E2E", precioActual: 5 },
  ];
  const resultadoCom = {} as Catalogo["comidas"];
  for (const c of quieroComidas) {
    let existente = comidas.find((x) => x.nombre === c.nombre);
    if (!existente) existente = await (await api.post("/comidas", { data: { ...c, activo: true } })).json();
    resultadoCom[c.tipoMenu] = existente!;
  }
  await api.dispose();
  return { habitaciones: resultadoHab, comidas: resultadoCom };
}

/**
 * Fechas lejanas y distintas en cada ejecución, para que los tests no choquen
 * con reservas aprobadas de ejecuciones anteriores.
 */
const BASE_DIAS = 3650 + (Math.floor(Date.now() / 1000) % 20000);
export function dia(desplazamiento: number): string {
  const d = new Date(Date.UTC(2027, 0, 1));
  d.setUTCDate(d.getUTCDate() + BASE_DIAS + desplazamiento);
  return d.toISOString().slice(0, 10);
}

/** Hoy en la zona del campamento. */
export function hoyCampamento(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Havana" }).format(new Date());
}

export async function crearReservaApi(api: Api, datos: Record<string, unknown>) {
  const res = await api.post("/reservaciones", {
    data: { nombreContacto: "Contacto E2E", telefonoContacto: "+53 5000 0000", cantPersonas: 80, ...datos },
  });
  expect(res.ok(), `crear reserva: ${await res.text()}`).toBeTruthy();
  return (await res.json()) as { id: number; nombreIglesia: string; fechaInicio: string; fechaFin: string };
}
