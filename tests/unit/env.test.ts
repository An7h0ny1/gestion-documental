import { describe, expect, it } from "vitest";
import { validateEnv } from "@/lib/env";

describe("validateEnv", () => {
  it("acepta una configuración válida", () => {
    const env = validateEnv({
      DATABASE_URL: "postgresql://usuario:contrasena@127.0.0.1:5432/documental",
      APP_URL: "http://localhost:3000",
    });

    expect(env.APP_URL).toBe("http://localhost:3000");
    expect(env.DATABASE_URL).toContain("postgresql://");
  });

  it("falla con mensaje claro cuando faltan variables", () => {
    expect(() => validateEnv({})).toThrowError(/DATABASE_URL/);
    expect(() => validateEnv({})).toThrowError(/APP_URL/);
    expect(() => validateEnv({})).toThrowError(/Revise el archivo \.env/);
  });

  it("falla cuando APP_URL no es una URL válida", () => {
    expect(() =>
      validateEnv({
        DATABASE_URL: "postgresql://usuario:contrasena@127.0.0.1:5432/documental",
        APP_URL: "no-es-una-url",
      }),
    ).toThrowError(/APP_URL/);
  });

  it("exige AUDIT_HMAC_SECRET en producción", () => {
    expect(() =>
      validateEnv({
        NODE_ENV: "production",
        DATABASE_URL: "postgresql://usuario:contrasena@127.0.0.1:5432/documental",
        APP_URL: "http://localhost:3000",
      }),
    ).toThrowError(/AUDIT_HMAC_SECRET/);
  });

  it("exige BETTER_AUTH_SECRET en producción", () => {
    expect(() =>
      validateEnv({
        NODE_ENV: "production",
        DATABASE_URL: "postgresql://usuario:contrasena@127.0.0.1:5432/documental",
        APP_URL: "http://localhost:3000",
        AUDIT_HMAC_SECRET: "audit-secret-0123456789abcdef0123456789",
      }),
    ).toThrowError(/BETTER_AUTH_SECRET/);
  });
});
