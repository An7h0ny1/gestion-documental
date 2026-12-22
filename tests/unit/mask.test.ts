import { describe, expect, it } from "vitest";
import { maskIdentifier } from "@/lib/mask";

describe("maskIdentifier", () => {
  it("conserva solo los últimos 4 caracteres precedidos de ****", () => {
    expect(maskIdentifier("ABC-987654")).toBe("****7654");
  });

  it("devuelve solo **** cuando tiene exactamente 4 caracteres", () => {
    expect(maskIdentifier("1234")).toBe("****");
  });

  it("devuelve solo **** cuando tiene menos de 4 caracteres", () => {
    expect(maskIdentifier("12")).toBe("****");
    expect(maskIdentifier("")).toBe("****");
  });
});
