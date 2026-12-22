import { describe, expect, it } from "vitest";
import {
  MAX_LOGIN_FAILURES_PER_EMAIL,
  MAX_LOGIN_FAILURES_PER_IP,
  evaluateLoginLimit,
} from "@/modules/auth/rate-limit";

describe("límite de intentos de inicio de sesión", () => {
  it("permite hasta 4 fallos por correo y 19 por IP", () => {
    expect(MAX_LOGIN_FAILURES_PER_EMAIL).toBe(5);
    expect(MAX_LOGIN_FAILURES_PER_IP).toBe(20);
    expect(evaluateLoginLimit(4, 19).allowed).toBe(true);
  });

  it("bloquea al alcanzar 5 fallos por correo", () => {
    expect(evaluateLoginLimit(5, 0).allowed).toBe(false);
  });

  it("bloquea al alcanzar 20 fallos por IP", () => {
    expect(evaluateLoginLimit(0, 20).allowed).toBe(false);
  });
});
