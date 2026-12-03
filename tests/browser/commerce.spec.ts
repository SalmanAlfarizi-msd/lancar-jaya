import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");
test("manager commerce workspace and customer saved profile", async ({
  page,
  browser,
}) => {
  await page.goto("/admin/usaha");
  await page
    .getByLabel("Kunci pengelola", { exact: true })
    .fill(process.env.ADMIN_KEY!);
  await page
    .getByRole("button", { name: "Masuk pengelola", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Pengaturan usaha", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Pengaturan usaha", exact: true })
    .click();
  await expect(
    page.getByLabel("Nomor rekening", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Produk asli", exact: true }).click();
  await expect(
    page.getByText("Unggah foto asli dan masukkan informasi", { exact: false }),
  ).toBeVisible();
  await page.screenshot({
    path: "docs/evidence/commerce-admin.png",
    fullPage: false,
  });
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const c = await ctx.newPage();
  await c.goto("/akun?mode=daftar");
  await c.getByLabel("Nama lengkap", { exact: true }).fill("Uji Profil");
  await c
    .getByLabel("Email", { exact: true })
    .fill(`profile-${Date.now()}@example.com`);
  await c.getByLabel("Kata sandi", { exact: true }).fill("Test-account-123");
  await c
    .getByLabel("Ulangi kata sandi", { exact: true })
    .fill("Test-account-123");
  await c.getByRole("button", { name: "Buat akun", exact: true }).click();
  await expect(
    c.getByRole("heading", { name: "Profil & alamat saya" }),
  ).toBeVisible();
  await c.getByRole("button", { name: "Tambah alamat", exact: true }).click();
  await c.getByLabel("Nama alamat", { exact: true }).fill("Rumah");
  await c.getByLabel("Nomor WhatsApp", { exact: true }).fill("08123456789");
  await c
    .getByLabel("Alamat lengkap", { exact: true })
    .fill("Dusun Contoh");
  await c.getByLabel("Kecamatan / kota", { exact: true }).fill("Kecamatan Contoh");
  await c.getByLabel("Kode pos", { exact: true }).fill("61181");
  await c.getByRole("button", { name: "Simpan profil", exact: true }).click();
  await expect(
    c.getByText("Perubahan tersimpan.", { exact: true }),
  ).toBeVisible();
  await c.reload();
  await expect(c.getByLabel("Nama alamat", { exact: true })).toHaveValue(
    "Rumah",
  );
  expect(
    await c.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true);
  await c.getByRole("heading", { name: "Profil & alamat saya" }).scrollIntoViewIfNeeded();
  await c.screenshot({
    path: "docs/evidence/commerce-profile-mobile.png",
    fullPage: false,
  });
  await ctx.close();
});
