/** The EN | FR switch is on every screen and remembered (D-068). */
import { expect, test } from "@playwright/test";
import { APPS } from "./accounts.ts";

for (const app of ["techverse", "housing", "management"] as const) {
  test(`${app}: the sign-in screen switches to French and stays French`, async ({ page }) => {
    await page.goto(`${APPS[app]}/sign-in`);
    await expect(page.locator("html")).toHaveAttribute("lang", "en"); // browser says en-GB
    await page.waitForLoadState("networkidle"); // the switch works once the page is interactive
    await page.getByRole("button", { name: "Français" }).first().click();
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Se connecter");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "English" }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sign in");
  });
}
