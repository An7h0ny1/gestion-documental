import { describe, expect, it } from "vitest";
import {
  PERMISSION_ACTIONS,
  PERMISSION_MATRIX,
  ROLES,
  hasPermission,
} from "@/modules/auth/permissions";

describe("matriz de permisos", () => {
  it("define exactamente los cuatro roles y las siete acciones", () => {
    expect([...ROLES]).toEqual(["Consulta", "Registro", "Validador", "Admin"]);
    expect(PERMISSION_ACTIONS).toHaveLength(7);
  });

  it("tiene 16 celdas 'No' y 12 celdas 'Sí'", () => {
    let yes = 0;
    let no = 0;
    for (const action of PERMISSION_ACTIONS) {
      for (const roleName of ROLES) {
        if (PERMISSION_MATRIX[action].includes(roleName)) yes++;
        else no++;
      }
    }
    expect(yes).toBe(12);
    expect(no).toBe(16);
  });

  it("un usuario con varios roles obtiene la unión de permisos", () => {
    expect(hasPermission(["Consulta", "Registro"], "CREATE_EDIT")).toBe(true);
    expect(hasPermission(["Consulta", "Registro"], "VERIFY")).toBe(false);
    expect(hasPermission(["Registro", "Validador"], "VIEW_PROTECTED")).toBe(true);
    expect(hasPermission(["Validador", "Admin"], "MANAGE_USERS")).toBe(true);
    expect(hasPermission(["Validador", "Admin"], "SEARCH_VIEW")).toBe(true);
  });

  it("Admin no ve registros ni auditoría salvo su matriz asignada", () => {
    expect(hasPermission(["Admin"], "SEARCH_VIEW")).toBe(false);
    expect(hasPermission(["Admin"], "FILE_OPEN")).toBe(false);
    expect(hasPermission(["Admin"], "VIEW_PROTECTED")).toBe(false);
    expect(hasPermission(["Admin"], "MANAGE_USERS")).toBe(true);
    expect(hasPermission(["Admin"], "VIEW_AUDIT")).toBe(true);
  });
});
