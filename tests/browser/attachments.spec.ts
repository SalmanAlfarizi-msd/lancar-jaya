import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");

test("customer attaches image and PDF; manager views and downloads persisted references", async ({
  page,
  browser,
}) => {
  const name = `Lampiran uji ${Date.now()}`;
  await page.goto("/custom-order");
  await page.getByLabel("Nama pelanggan / nama contoh").fill(name);
  await page
    .getByLabel("Keterangan untuk file yang akan ditambahkan")
    .fill("Contoh warna dan susunan rak");
  await page
    .getByLabel("Pilih foto atau file")
    .setInputFiles("apps/web/public/images/senada-concept.webp");
  await expect(
    page.getByText(
      "Lampiran siap. Kirim formulir untuk menyertakannya pada pesanan.",
    ),
  ).toBeVisible();
  await expect(
    page.getByAltText("Pratinjau senada-concept.webp"),
  ).toBeVisible();
  await page
    .getByLabel("Pilih foto atau file")
    .setInputFiles({
      name: "ukuran.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(
        "%PDF-1.4\n% Synthetic attachment test\n" +
          " ".repeat(150000) +
          "\n%%EOF",
      ),
    });
  await expect(
    page.getByText(
      "Lampiran siap. Kirim formulir untuk menyertakannya pada pesanan.",
    ),
  ).toBeVisible();
  await page.getByRole("button", { name: "Kirim permintaan lemari" }).click();
  await page.getByRole("link", { name: "Lihat permintaan" }).click();
  await page.reload();
  const order = page.locator("article.custom-order").filter({ hasText: name });
  await expect(order.locator(".order-attachments").first()).toContainText(
    "ukuran.pdf",
  );
  await order
    .getByRole("button", { name: "Lihat foto", exact: true })
    .first()
    .click();
  await expect(
    order.getByAltText("senada-concept.webp", { exact: true }),
  ).toBeVisible();
  const staffContext = await browser.newContext();
  try {
    const staff = await staffContext.newPage();
    await staff.goto("/admin/custom-orders");
    await staff.getByLabel("Kunci staf").fill(process.env.ADMIN_KEY!);
    await staff
      .getByRole("button", { name: "Masuk pengelola", exact: true })
      .click();
    const managed = staff
      .locator("article.custom-order")
      .filter({ hasText: name });
    await managed
      .getByRole("button", { name: "Lihat foto", exact: true })
      .first()
      .click();
    await expect(
      managed.getByAltText("senada-concept.webp", { exact: true }),
    ).toBeVisible();
    const pdf = managed
      .locator(".order-file")
      .filter({ hasText: "ukuran.pdf" })
      .first();
    const download = staff.waitForEvent("download");
    await pdf.getByRole("button", { name: "Unduh file" }).click();
    expect((await download).suggestedFilename()).toBe("ukuran.pdf");
  } finally {
    await staffContext.close();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/custom-order");
  await page
    .getByLabel("Pilih foto atau file")
    .setInputFiles({
      name: "test.exe",
      mimeType: "application/octet-stream",
      buffer: Buffer.from("bad"),
    });
  await expect(
    page.getByText(/Pilih JPG, PNG, WEBP, atau PDF berukuran/),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBeTruthy();
  await page.screenshot({
    path: "docs/evidence/attachments-mobile.png",
    fullPage: true,
    caret: "initial",
  });
});
