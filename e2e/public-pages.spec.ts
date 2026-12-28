import { expect, test } from "@playwright/test";

test("home page shows the account actions", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Create Account" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in" }).first()).toBeVisible();
});

for (const path of ["/faq", "/how-it-works", "/security", "/privacy", "/terms"]) {
  test(`${path} opens`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.ok()).toBeTruthy();
    await expect(page.locator("main").first()).toBeVisible();
  });
}

test("create account link opens signup", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Create Account" }).first().click();
  await expect(page).toHaveURL(/\/signup/);
});
