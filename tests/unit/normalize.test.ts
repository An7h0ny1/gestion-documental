import { describe, expect, it } from "vitest";
import { normalizeSearch } from "@/lib/normalize";

describe("normalizeSearch", () => {
  it("convierte a minúsculas y elimina tildes", () => {
    expect(normalizeSearch("María José Álvarez")).toBe("maria jose alvarez");
  });

  it("normaliza la eñe como n sin tilde", () => {
    expect(normalizeSearch("Niño Muñoz")).toBe("nino munoz");
  });

  it("colapsa espacios y recorta extremos", () => {
    expect(normalizeSearch("  Planilla   de   Nóminas  ")).toBe(
      "planilla de nominas",
    );
  });
});
