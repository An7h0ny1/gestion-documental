import { expect, test } from "@playwright/test";

test("la página de inicio muestra el diseño base", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Consulta documental", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Navegación disponible próximamente.")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Sistema de consulta documental" }),
  ).toBeVisible();
});
