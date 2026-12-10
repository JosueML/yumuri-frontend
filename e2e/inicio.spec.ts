import { expect, test } from "@playwright/test";

test("la app arranca y conecta con la API", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Panel de reservas" }),
  ).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("API conectada");
});
