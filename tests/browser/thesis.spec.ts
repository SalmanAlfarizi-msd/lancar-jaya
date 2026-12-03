import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");

test("wardrobe configurator passes the selected dimensions into custom ordering", async ({
  page,
}) => {
  await page.goto("/produk/teduh");
  await page
    .getByRole("spinbutton", { name: "Lebar cm", exact: true })
    .fill("180");
  const link = page.getByRole("link", {
    name: "Ajukan rancangan ke pengelola",
  });
  await expect(link).toHaveAttribute("href", /width=180/);
  await link.click();
  await expect(page.getByLabel("Model furnitur", { exact: true })).toHaveValue(
    "Lemari Teduh",
  );
  await expect(page.getByLabel("Lebar (cm)", { exact: true })).toHaveValue(
    "180",
  );
  await expect(page.locator("header .brand")).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "Navigasi utama" })
      .getByRole("link", { name: "Ide Ruangan", exact: true }),
  ).toBeVisible();
});

test("thesis customer and manager complete review, revision, offer and approval", async ({
  page,
  browser,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const name = `Pelanggan simulasi ${Date.now()}`;
  await page.goto("/custom-order");
  await page.getByLabel("Nama pelanggan / nama contoh").fill(name);
  await page.getByRole("button", { name: "Kirim permintaan lemari" }).click();
  await expect(
    page.getByRole("heading", { name: "Permintaan tersimpan." }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Lihat permintaan" }).click();
  const customerOrder = page
    .locator("article.custom-order")
    .filter({ hasText: name });
  await expect(customerOrder).toContainText("Menunggu pemeriksaan");

  const managerContext = await browser.newContext();
  const manager = await managerContext.newPage();
  try {
    await manager.goto("/admin/custom-orders");
    await manager.getByLabel("Kunci staf").fill(process.env.ADMIN_KEY!);
    await manager.getByRole("button", { name: "Masuk pengelola" }).click();
    const managerOrder = manager
      .locator("article.custom-order")
      .filter({ hasText: name });
    await expect(managerOrder).toBeVisible();
    await managerOrder.getByRole("button", { name: "Mulai pemeriksaan" }).click();
    await managerOrder
      .getByRole("button", { name: "Muat contoh draf" })
      .click();
    await expect(managerOrder.locator(".custom-total")).toContainText(
      "4.375.000",
    );
    await managerOrder
      .getByLabel("Hasil pemeriksaan internal")
      .fill(
        "SIMULASI: kebutuhan bahan contoh diperiksa; belum data produksi nyata.",
      );
    await managerOrder
      .getByLabel("Catatan penawaran untuk pelanggan")
      .fill("Penawaran simulasi untuk spesifikasi lemari versi pertama.");
    for (const label of ["Yang termasuk dalam harga", "Yang tidak termasuk dalam harga", "Perkiraan waktu pengerjaan", "Dasar perkiraan waktu"]) await managerOrder.locator(".custom-cost").getByLabel(label, { exact: true }).fill("Informasi sintetis untuk pengujian");
    await managerOrder.getByRole("button", { name: "Kirim penawaran", exact: true }).click();
    await expect(managerOrder).toContainText("Penawaran tersedia");
    await page.getByRole("button", { name: "Perbarui daftar" }).click();
    await expect(customerOrder.locator(".custom-offer")).toContainText(
      "4.375.000",
    );
    await expect(customerOrder).not.toContainText(
      "kebutuhan bahan contoh diperiksa",
    );
    await customerOrder
      .getByText("Ajukan perubahan spesifikasi", { exact: true })
      .click();
    await customerOrder.getByLabel("Lebar (cm)", { exact: true }).fill("180");
    await customerOrder
      .getByLabel("Alasan perubahan")
      .fill("Lebar disesuaikan menjadi 180 cm.");
    await customerOrder.getByRole("button", { name: "Kirim revisi" }).click();
    await expect(customerOrder).toContainText("VERSI 2");
    await expect(
      customerOrder.getByRole("button", { name: /Setujui penawaran/ }),
    ).toHaveCount(0);
    await manager.getByRole("button", { name: "Perbarui daftar" }).click();
    await managerOrder.getByRole("button", { name: "Mulai pemeriksaan" }).click();
    await managerOrder
      .getByRole("button", { name: "Muat contoh draf" })
      .click();
    await managerOrder
      .getByLabel("Total jam-orang", { exact: true })
      .fill("40");
    await managerOrder
      .getByLabel("Hasil pemeriksaan internal")
      .fill("SIMULASI revisi: jam-orang menjadi 40.");
    await managerOrder
      .getByLabel("Catatan penawaran untuk pelanggan")
      .fill("Penawaran simulasi versi kedua, lebar 180 cm.");
    await expect(managerOrder.locator(".custom-total")).toContainText(
      "4.625.000",
    );
    await manager.screenshot({
      path: "docs/evidence/thesis-manager.png",
      fullPage: true,
      caret: "initial",
    });
    for (const label of ["Yang termasuk dalam harga", "Yang tidak termasuk dalam harga", "Perkiraan waktu pengerjaan", "Dasar perkiraan waktu"]) await managerOrder.locator(".custom-cost").getByLabel(label, { exact: true }).fill("Informasi sintetis untuk pengujian");
    await managerOrder.getByRole("button", { name: "Kirim penawaran", exact: true }).click();
    await expect(managerOrder).toContainText("Penawaran tersedia");
    await page.getByRole("button", { name: "Perbarui daftar" }).click();
    await expect(customerOrder.locator(".custom-offer")).toContainText(
      "4.625.000",
    );
    await customerOrder
      .getByRole("button", { name: "Setujui penawaran versi 2" })
      .click();
    await expect(customerOrder).toContainText("Disetujui pelanggan");
    await page.reload();
    await expect(customerOrder).toContainText("Disetujui pelanggan");
    await customerOrder.locator(".custom-history > summary").click();
    await expect(customerOrder.locator(".custom-history")).toContainText(
      "4.375.000",
    );
    await page.screenshot({
      path: "docs/evidence/thesis-order.png",
      fullPage: true,
      caret: "initial",
    });
    expect(errors).toEqual([]);
  } finally {
    await managerContext.close();
  }
});

test("thesis navigation, responsive forms, and accessibility", async ({
  page,
}) => {
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of [
      "/",
      "/katalog",
      "/custom-order",
      "/pesanan-custom",
      "/admin/custom-orders",
    ]) {
      await page.goto(route);
      await expect(page.locator("main")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        `${width}: ${route}`,
      ).toBeTruthy();
    }
  }
  await page.goto("/custom-order");
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(audit.violations).toEqual([]);
  await page.screenshot({
    path: "docs/evidence/thesis-request-desktop.png",
    fullPage: true,
    caret: "initial",
  });
  await page.goto("/");
  await page.screenshot({
    path: "docs/evidence/thesis-home-desktop.png",
    fullPage: true,
    caret: "initial",
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/custom-order");
  await page.screenshot({
    path: "docs/evidence/thesis-request-mobile.png",
    fullPage: true,
    caret: "initial",
  });
  await page
    .locator("footer")
    .getByRole("link", { name: "Pesanan kustom", exact: true })
    .click();
  await expect(page).toHaveURL(/pesanan-custom/);
});
