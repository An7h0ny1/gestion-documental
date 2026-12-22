import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const checkDatabaseConnection = vi.fn();

vi.mock("@/db/client", () => ({
  checkDatabaseConnection,
}));

describe("GET /api/health", () => {
  beforeEach(() => {
    vi.resetModules();
    checkDatabaseConnection.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("responde ok cuando la base de datos está disponible", async () => {
    checkDatabaseConnection.mockResolvedValue(undefined);
    const { GET } = await import("@/app/api/health/route");

    const response = await GET();
    const body = (await response.json()) as { status: string };

    expect(response.status).toBe(200);
    expect(body).toEqual({ status: "ok" });
  });

  it("responde 503 sin revelar detalles cuando la base falla", async () => {
    checkDatabaseConnection.mockRejectedValue(
      new Error("password=supersecreto host=interno"),
    );
    const { GET } = await import("@/app/api/health/route");

    const response = await GET();
    const body = (await response.json()) as { status: string };
    const text = JSON.stringify(body);

    expect(response.status).toBe(503);
    expect(body).toEqual({ status: "error" });
    expect(text).not.toContain("supersecreto");
    expect(text).not.toContain("host=interno");
  });
});
