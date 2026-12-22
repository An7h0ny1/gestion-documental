import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";

const migrationsDir = path.resolve(process.cwd(), "src/db/migrations");
const entries = readdirSync(migrationsDir, { withFileTypes: true });
const hasSqlMigrations = entries.some(
  (entry) => entry.isFile() && entry.name.endsWith(".sql"),
);

if (!hasSqlMigrations) {
  console.log("db:migrate: no hay migraciones SQL para aplicar (fase 1).");
  process.exit(0);
}

const result = spawnSync("pnpm", ["exec", "drizzle-kit", "migrate"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: process.env,
});

if (result.error) {
  console.error("db:migrate: no se pudo ejecutar drizzle-kit.");
  console.error(result.error.message);
  process.exit(1);
}

process.exit(result.status ?? 1);
