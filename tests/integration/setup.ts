import fs from "node:fs";
import path from "node:path";
import { resetEnvCache } from "@/lib/env";

/** Carga .env local (si existe) antes de importar la aplicación en las pruebas. */
function loadLocalEnv(): void {
  const file = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index <= 0) continue;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadLocalEnv();
if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}
process.env.APP_URL ??= "http://localhost:3000";
process.env.AUDIT_HMAC_SECRET ??= "test-audit-hmac-secret-0123456789abcdef";
resetEnvCache();
