# Yumuri Frontend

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
  API responde como si aceptara pero no guarda nada) y admite `captchaToken` cuando la API active un CAPTCHA
  (hoy hay widget para Turnstile, que necesitará que la configuración exponga la clave pública). Acepta
  `?entrada=YYYY-MM-DD&salida=YYYY-MM-DD` para llegar con las fechas puestas.
- **`/disponibilidad`:** consulta de un rango (`GET /publico/disponibilidad`) y calendario mensual de días ocupados
  (`GET /publico/calendario?mes=YYYY-MM`).

Qué se muestra lo decide `GET /publico/configuracion`: el nombre, la dirección, el teléfono y el email del campamento
(nunca están escritos en el código), si las solicitudes y la disponibilidad están habilitadas, si los precios son
públicos, el mínimo y el máximo de personas y la regla de coincidencias. La configuración se guarda un minuto en el
servidor de Next para no gastar el límite de consultas por IP de la API.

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

### Secreto necesario: `BACKEND_REPO_TOKEN`

El backend es un repositorio privado y el `GITHUB_TOKEN` de Actions no puede leer otros repositorios. Para que el
job de e2e funcione hay que crear el secreto **`BACKEND_REPO_TOKEN`**:

1. En GitHub: *Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token*.
2. *Repository access:* solo `JosueML/yumuri-backend`. *Permissions → Repository → Contents:* **Read-only**.
3. En este repositorio: *Settings → Secrets and variables → Actions → New repository secret*, con el nombre
   `BACKEND_REPO_TOKEN` y el token como valor.

Sin el secreto, el job de e2e no falla: se salta y deja un aviso en el resumen de la ejecución.

### Variable opcional: `BACKEND_REF`

Por defecto el e2e usa la rama `master` del backend. Para probar contra otra rama (por ejemplo, la de los endpoints
públicos mientras su PR no esté fusionado), crea en *Settings → Secrets and variables → Actions → Variables* la
variable **`BACKEND_REF`** con el nombre de la rama. Si la API no tiene los endpoints `/publico`, los tests de las
páginas públicas se saltan.

## Estructura

```text
src/
  app/          rutas (App Router)
  lib/          cliente de la API, sesión y utilidades (solo servidor salvo indicación)
  test/         configuración de Vitest
e2e/            tests de Playwright
```
