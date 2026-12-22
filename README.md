# Gestion documental

Sistema de búsqueda, indexación y consulta documental para archivos institucionales.
Fase 1: cimientos del proyecto (sin funciones de negocio).

## Requisitos previos

- Git
- Node.js LTS (probado con Node 22)
- pnpm 10+
- Docker (con Docker Compose)

> En Windows con WSL, los comandos de Docker pueden ejecutarse desde Ubuntu/WSL.

## Configuración (desde un clon limpio)

1. Instalar dependencias:

```bash
pnpm install
```

2. Crear el archivo de entorno local a partir del ejemplo:

```bash
cp .env.example .env
```

En PowerShell:

```powershell
Copy-Item .env.example .env
```

3. Revisar `.env`. Para desarrollo local con Docker Compose, los valores de ejemplo funcionan tal cual.
   - `DATABASE_URL`: conexión PostgreSQL de la app.
   - `APP_URL`: URL base de la app.
   - `POSTGRES_*`: credenciales usadas por el contenedor `db`.

4. Levantar PostgreSQL:

```bash
docker compose up -d
```

La inicialización del contenedor crea la base de pruebas `documental_test` (script en `docker/initdb/01-create-test-db.sql`). Este script se ejecuta solo la primera vez que se crea el volumen.

5. Ejecutar migraciones:

```bash
pnpm db:migrate
```

6. Iniciar la aplicación:

```bash
pnpm dev
```

Abrir [http://localhost:3000](http://localhost:3000).

## Comandos

- `pnpm dev`: inicia el servidor de desarrollo.
- `pnpm build`: compila la aplicación para producción.
- `pnpm start`: inicia la app compilada.
- `pnpm lint`: ejecuta ESLint.
- `pnpm typecheck`: verifica tipos con TypeScript (`tsc --noEmit`).
- `pnpm test`: ejecuta pruebas unitarias/integración con Vitest.
- `pnpm test:e2e`: ejecuta pruebas E2E con Playwright.
- `pnpm db:generate`: genera migraciones Drizzle a partir del esquema.
- `pnpm db:migrate`: aplica migraciones Drizzle.
- `pnpm db:seed`: ejecuta el script de seed (fase 1: sin datos de negocio).

## Salud de la aplicación

- `GET /api/health`
  - `200` y `{ "status": "ok" }` cuando la base de datos responde.
  - `503` y `{ "status": "error" }` cuando no hay conexión (sin detalles internos).

## Estructura

```text
src/
  app/            # páginas y rutas (App Router)
  components/ui/  # componentes reutilizables
  modules/        # un directorio por módulo de negocio
  db/             # client.ts, schema/, migrations/
  lib/            # env.ts y utilidades
tests/
  unit/
  integration/
  e2e/
docker-compose.yml
.env.example
AGENTS.md
```

## Notas

- No se deben commitear archivos `.env` ni credenciales.
- En desarrollo, pruebas y demo se usan solo datos ficticios.
- Los cambios de esquema se hacen mediante migraciones versionadas; no se editan migraciones ya aplicadas.
