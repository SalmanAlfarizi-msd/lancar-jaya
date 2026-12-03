import { test, expect } from "@playwright/test";

test("visitor can register, log out and sign back in", async ({ page }) => {
  const email = `customer-${Date.now()}@example.com`;
  await page.goto("/akun?mode=daftar");
  await page.getByLabel("Nama lengkap", { exact: true }).fill("Pelanggan Uji");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Kata sandi", { exact: true }).fill("Test-account-123");
  await page.getByLabel("Ulangi kata sandi", { exact: true }).fill("Test-account-123");
  await page.getByRole("button", { name: "Buat akun", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Pelanggan Uji", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Keluar dari sesi" }).click();
  await expect(page.getByRole("heading", { name: "Selamat datang kembali." })).toBeVisible();
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Kata sandi", { exact: true }).fill("Wrong-password");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page.locator(".account-access [role=alert]")).toContainText("tidak cocok");
  await page.getByLabel("Kata sandi", { exact: true }).fill("Test-account-123");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Pelanggan Uji", exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Menu akun", { exact: true }).click();
  await expect(page.getByRole("link", { name: "Daftar akun baru" })).toBeVisible();
});
