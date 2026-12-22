import { describe, expect, it } from "vitest";
import { assertSeedAllowed } from "@/db/seed";

describe("assertSeedAllowed", () => {
  it("bloquea el seed en producción", () => {
    expect(() => assertSeedAllowed("production")).toThrow(/NODE_ENV=production/);
  });

  it("permite el seed en desarrollo, pruebas y demo", () => {
    expect(() => assertSeedAllowed("development")).not.toThrow();
    expect(() => assertSeedAllowed("test")).not.toThrow();
    expect(() => assertSeedAllowed(undefined)).not.toThrow();
  });
});
