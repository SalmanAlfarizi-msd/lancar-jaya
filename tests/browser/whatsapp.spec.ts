import { test, expect } from "@playwright/test";

test("checkout saves order and prepares WhatsApp without contacting recipient", async ({ page, context }) => {
  // No request reaches WhatsApp and no message is sent during this test.
  await context.route("https://wa.me/**", (route) => route.fulfill({ contentType: "text/html", body: "<h1>WhatsApp test interception</h1>" }));
  await page.goto("/produk/teduh");
  await page.getByRole("spinbutton", { name: "Lebar cm", exact: true }).fill("180");
  await expect(page.getByRole("button", { name: "Tambah ke keranjang", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Tambah ke keranjang", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "ditambahkan" })).toBeVisible();
  await page.goto("/checkout");
  await page.getByLabel("Nama penerima", { exact: true }).fill("Pelanggan Uji WA");
  await page.getByLabel("Email", { exact: true }).fill("wa-test@example.com");
  await page.getByLabel("Alamat", { exact: true }).fill("Alamat simulasi nomor 1");
  await page.getByLabel("Kota", { exact: true }).fill("Gresik");
  await page.getByLabel("Kode pos (5 angka)", { exact: true }).fill("61181");
  await page.getByRole("checkbox", { name: /Saya memahami/ }).check();
  await expect(page.getByRole("button", { name: "Buat pesanan & buka WhatsApp" })).toBeEnabled();
  const popupPromise = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Buat pesanan & buka WhatsApp" }).click();
  const popup = await popupPromise;
  await expect(popup).toHaveURL(/^https:\/\/wa\.me\/6280000000000\?/);
  const url = new URL(popup.url());
  const message = url.searchParams.get("text")!;
  expect(message).toContain("Lemari Teduh");
  expect(message).toContain("180 × 200 × 50 cm");
  expect(message).toContain("Pelanggan Uji WA");
  expect(message).toContain("Alamat simulasi nomor 1");
  expect(message).toContain("Total estimasi:");
  expect(message).toContain("SIMULASI WEBSITE");
  expect(message).not.toContain("breakdown");
  await expect(page).toHaveURL(/\/pesanan\//);
  expect(message).toContain(page.url().split("/").at(-1)!);
  await expect(page.getByRole("link", { name: "Lanjutkan ke WhatsApp" })).toHaveAttribute("href", popup.url());
  await expect(page.getByRole("heading", { name: "Status pesanan Anda." })).toBeVisible();
  await popup.close();
});

test("custom order replaces business partnership navigation and legacy page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Navigasi utama" }).getByRole("link", { name: "Pesan Kustom", exact: true }).click();
  await expect(page).toHaveURL(/custom-order/);
  await expect(page.getByLabel("Model lemari", { exact: true })).toBeVisible();
  await page.goto("/pro");
  await expect(page.getByLabel("Model lemari", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Perusahaan", { exact: true })).toHaveCount(0);
});
