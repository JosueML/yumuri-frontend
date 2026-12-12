# Yumuri Frontend

[English](README.md)

Panel web del sistema de reservas del **Campamento Yumuri**: las iglesias reservan el campamento con habitaciones
y comidas, y el personal gestiona las solicitudes, el calendario y el catálogo.

- **API:** [JosueML/yumuri-backend](https://github.com/JosueML/yumuri-backend) (NestJS). Su contrato está en
  `ENDPOINTS.md` y `README.md` de ese repositorio.
- **Stack:** Next.js 16 (App Router) · React 19 · TypeScript estricto · Tailwind CSS 4 · pnpm · Vitest · Playwright.

## Cómo funciona la conexión con la API (patrón BFF)

El navegador **nunca** llama a la API directamente ni ve el token:

1. El formulario de login llama a una *server action* de Next, que hace `POST /auth/login` contra la API.
2. El JWT se guarda en una cookie `httpOnly` (`secure` en producción, `sameSite=lax`, 8 h, como el token).
3. Las páginas y las acciones se ejecutan en el servidor de Next, que llama a la API con
   `Authorization: Bearer <token>`. Por eso no hace falta configurar CORS en la API.
4. Si la API responde `401` (token caducado o usuario eliminado), se borra la cookie y se vuelve al login.

## Páginas públicas (sin sesión)

Fuera del panel, para que las iglesias soliciten reserva sin cuenta. Usan los endpoints `/publico/*` de la API
(sección 9 de `ENDPOINTS.md`):

- **`/solicitar`:** formulario con las habitaciones y comidas activas (`GET /publico/catalogo`) que envía a
  `POST /publico/solicitudes`. Incluye el campo trampa oculto `sitioWeb` (debe ir vacío; si un robot lo rellena, la
  API responde como si aceptara pero no guarda nada) y envía `captchaToken` cuando la API activa un CAPTCHA
  (ver más abajo). Acepta
  `?entrada=YYYY-MM-DD&salida=YYYY-MM-DD` para llegar con las fechas puestas.
- **`/disponibilidad`:** consulta de un rango (`GET /publico/disponibilidad`) y calendario mensual de días ocupados
  (`GET /publico/calendario?mes=YYYY-MM`).

Qué se muestra lo decide `GET /publico/configuracion`: el nombre, la dirección, el teléfono y el email del campamento
(nunca están escritos en el código), si las solicitudes y la disponibilidad están habilitadas, si los precios son
públicos, el mínimo y el máximo de personas y la regla de coincidencias. La configuración se guarda un minuto en el
servidor de Next para no gastar el límite de consultas por IP de la API.

### CAPTCHA del formulario

`GET /publico/configuracion` devuelve `captcha: { activo, proveedor, clavePublica }`. El formulario admite
**Cloudflare Turnstile**, **Google reCAPTCHA v2 (casilla)** y **hCaptcha** (`proveedor`: `turnstile`, `recaptcha` o
`hcaptcha`):

- Con `activo: false` no cambia nada: ni widget ni scripts de terceros.
- Con `activo: true` se carga el script oficial del proveedor solo en `/solicitar` y su token se envía a
  `POST /publico/solicitudes` como `captchaToken`.
- Si `activo` es `true` pero falta `clavePublica` (o el proveedor es desconocido), el formulario muestra un aviso y
  no deja enviar.
- Si la API rechaza el token (`400`), el widget se reinicia y se pide completarlo de nuevo. Los tokens son de un solo
  uso, así que también se reinicia tras cualquier otro error al que la API haya respondido.

Hoy la app no envía Content-Security-Policy. Si se añade una (en `next.config.ts` o en el proxy), hay que permitir los
dominios del proveedor en `script-src`, `frame-src` y `connect-src`: `challenges.cloudflare.com` (Turnstile),
`www.google.com` y `www.gstatic.com` (reCAPTCHA), y `hcaptcha.com` y `*.hcaptcha.com` (hCaptcha).

## Requisitos

- Node.js 22 y pnpm 10 (`corepack enable` instala la versión fijada en `package.json`).
- El backend arrancado en local (por defecto en `http://localhost:3000`).

## Arrancar en local contra el backend

1. **Backend** (en otra carpeta):

   ```bash
   git clone https://github.com/JosueML/yumuri-backend
   ```

   ```bash
   cd yumuri-backend && pnpm install && cp .env.example .env
   ```

   Edita `.env`: pon un `JWT_SECRET` largo y un `ADMIN_EMAIL` / `ADMIN_PASSWORD` (mín. 8 caracteres); el admin se
   crea al arrancar si no hay usuarios. Después:

   ```bash
   pnpm run start:dev
   ```

   La API queda en `http://localhost:3000` (Swagger en `/docs`).

2. **Frontend** (este repositorio):

   ```bash
   pnpm install
   ```

   ```bash
   cp .env.example .env.local
   ```

   ```bash
   pnpm dev
   ```

   Abre `http://localhost:3001` y entra con el admin del backend.

### Variables de entorno

| Variable | Descripción |
|---|---|
| `API_URL` | URL base de la API. Solo la usa el servidor de Next. En local `http://localhost:3000`. |
| `FORWARD_CLIENT_IP` | Opcional (`1`). Reenvía a la API la IP del cliente en `X-Forwarded-For`. |

> **Límite de peticiones.** La API limita a 100 peticiones por minuto y 5 intentos de login por minuto **por IP**.
> Con el patrón BFF todas las peticiones salen del servidor de Next, así que sin más configuración todos los
> usuarios compartirían ese límite. En producción, con Next detrás de un proxy inverso de confianza, activa
> `FORWARD_CLIENT_IP=1` en el frontend y `TRUST_PROXY=1` en la API para que el límite se aplique por usuario.
> No lo actives si Next está expuesto directamente a Internet: el cliente podría falsificar su IP.

## Scripts

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Servidor de desarrollo en el puerto 3001 |
| `pnpm build` / `pnpm start` | Build de producción y servidor en el puerto 3001 |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | Genera los tipos de rutas de Next y ejecuta `tsc --noEmit` |
| `pnpm test` | Tests unitarios (Vitest) |
| `pnpm test:e2e` | Tests e2e (Playwright) contra el backend real |

## Tests e2e en local

Los e2e usan la API real con una base de datos SQLite temporal. Con el backend compilado (`pnpm run build`):

```bash
NODE_ENV=development DB_TYPE=sqlite DB_FILE=/tmp/yumuri-e2e.sqlite JWT_SECRET=secreto-e2e ADMIN_EMAIL=admin@yumuri.test ADMIN_PASSWORD=admin-e2e-12345 TRUST_PROXY=1 TZ=America/Havana node dist/main
```

Y en este repositorio:

```bash
pnpm build && E2E_ADMIN_EMAIL=admin@yumuri.test E2E_ADMIN_PASSWORD=admin-e2e-12345 pnpm test:e2e
```

Playwright arranca Next en el puerto 3001 con `FORWARD_CLIENT_IP=1`. Borra el archivo SQLite para empezar de cero.

## CI

`.github/workflows/ci.yml` se ejecuta en cada PR y en cada push a `main`:

- **calidad:** Node 22, pnpm, `pnpm install --frozen-lockfile`, lint, `tsc --noEmit`, Vitest y `next build`.
- **e2e:** clona el backend, lo arranca con SQLite temporal y un admin de prueba, y ejecuta Playwright.

El job de e2e solo se ejecuta si el repositorio tiene el secreto de Actions **`BACKEND_REPO_TOKEN`**; sin él se
salta y deja un aviso en el resumen. Sirve cualquier token con lectura sobre `JosueML/yumuri-backend`. La variable
opcional de Actions **`BACKEND_REF`** permite probar contra otra rama del backend en lugar de `master`.

## Despliegue

Es una app Next.js estándar en el puerto 3001:

```bash
pnpm build && pnpm start
```

Define `NODE_ENV=production`, `API_URL` (la dirección interna de la API si están en la misma red) y, detrás de un
proxy inverso, `FORWARD_CLIENT_IP=1`. En Dokploy se construye con Nixpacks (`NIXPACKS_NODE_VERSION=22`). El
frontend no guarda secretos: la clave del JWT solo está en la API.

## Estructura

```text
src/
  app/          rutas (App Router)
  lib/          cliente de la API, sesión y utilidades (solo servidor salvo indicación)
  test/         configuración de Vitest
e2e/            tests de Playwright
```

## Licencia

[MIT](LICENSE) © JosueML
