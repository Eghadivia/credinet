import { expect, test } from "@playwright/test";

test("login page shows the sign-in form", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByPlaceholder("Enter your email or phone")).toBeVisible();
  await expect(page.getByPlaceholder("••••••••")).toBeVisible();
  await expect(page.getByRole("button", { name: "Login" })).toBeVisible();
});

test("empty login stays on the login page", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByPlaceholder("Enter your email or phone")).toBeVisible();
});

test("guest is sent to login from the dashboard", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});

test("guest is sent to login from wallet and payments", async ({ page }) => {
  await page.goto("/wallet");
  await expect(page).toHaveURL(/\/login/);

  await page.goto("/payments/data");
  await expect(page).toHaveURL(/\/login/);
});
