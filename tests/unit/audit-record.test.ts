import { describe, expect, it } from "vitest";
import {
  AUDIT_OPERATIONS,
  sanitizeAuditValue,
} from "@/modules/audit/record";

describe("sanitización de eventos de auditoría", () => {
  it("admite VIEW_PROTECTED y CONSULTATION_RESULT sin generar eventos", () => {
    expect(AUDIT_OPERATIONS).toContain("VIEW_PROTECTED");
    expect(AUDIT_OPERATIONS).toContain("CONSULTATION_RESULT");
  });

  it("elimina contraseñas y tokens en cualquier nivel", () => {
    const clean = sanitizeAuditValue({
      password: "secreto-muy-largo",
      token: "abc",
      accessToken: "xyz",
      nested: { passwordConfirm: "secreto", roles: ["Admin"] },
      items: [{ refresh_token: "secreto", operation: "CREATE" }],
    });
    expect(JSON.stringify(clean)).not.toContain("secreto");
    expect(JSON.stringify(clean)).not.toContain("xyz");
    expect(clean).toEqual({
      nested: { roles: ["Admin"] },
      items: [{ operation: "CREATE" }],
    });
  });

  it("enmascara identificaciones y salarios en valores anteriores", () => {
    const clean = sanitizeAuditValue({
      identificationNumber: "ABC-987654",
      salary: "4500000",
      email: "ana.maria@universidad.edu",
      roles: ["Consulta"],
    });
    expect(clean).toEqual({
      identificationNumber: "****7654",
      salary: "****0000",
      email: "****.edu",
      roles: ["Consulta"],
    });
  });

  it("conserva los HMAC usados para el límite de intentos", () => {
    const clean = sanitizeAuditValue({
      email_hmac: "abcdef0123",
      ip_hmac: "1234567890",
    });
    expect(clean).toEqual({
      email_hmac: "abcdef0123",
      ip_hmac: "1234567890",
    });
  });
});
