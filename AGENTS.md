# AGENTS.md

## 1. Contexto y reglas del proyecto (entregar siempre)

### Qué se construye

Sistema de búsqueda, indexación y consulta documental para archivos institucionales de una
universidad. Primer caso de uso: nóminas históricas (ejemplo: hallar la planilla de 1976 donde
aparece una docente). No reemplaza OneDrive ni el archivo físico: construye un índice de lo que
existe y dónde está.

### Reglas que nunca se rompen

- No modificar la clasificación archivística institucional ni inventar series, subseries o
  dependencias.
- Unidad documental, archivo digital y dato contenido son tres cosas distintas. Una carpeta digital
  no es una unidad documental.
- No inventar fechas ni ubicaciones. Desconocido se guarda como NULL y se muestra como "No
  registrado".
- Distinguir siempre entre desconocido, registrado y verificado.
- No fusionar ni asociar personas solo porque tienen el mismo nombre.
- No presentar datos dudosos como confirmados.
- No borrar documentos ni registros por parecer duplicados. Nada de ON DELETE CASCADE sobre
  datos documentales.
- No expedir certificaciones oficiales.
- Toda autorización se comprueba en el servidor, no solo ocultando botones.
- No copiar números de identificación ni salarios a logs o mensajes de error.
- Sin resultados, el texto es: "No se encontraron coincidencias en los documentos registrados en el
  sistema."
- En desarrollo, pruebas y demo se usan SOLO datos ficticios.

### Convenciones

- Código, tablas y columnas en inglés (snake_case en la base). Interfaz y mensajes en español.
- TypeScript en modo estricto. Toda entrada del usuario se valida en el servidor con Zod.
- Esquemas de Drizzle en `src/db/schema/` y exportados desde `src/db/schema/index.ts`.
- Validación (Zod), servicios y lógica de negocio en `src/modules/<modulo>/`. Las páginas no
  consultan la base directamente. Utilidades puras sin acceso a datos en `src/lib/`.
- Cambios de esquema solo mediante migraciones versionadas. Nunca editar una migración ya
  aplicada.
- Secretos en .env (fuera de git), con un .env.example sin valores reales.
- Cada fase termina con lint, typecheck, pruebas y build en verde.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
