import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const runtimeErrors = new WeakMap<object, string[]>();
test("navigation highlights only the current section across route changes", async ({
  page,
}) => {
  await page.goto("/inspirasi");
  const nav = page.getByRole("navigation", { name: "Navigasi utama" });
  for (const [label, path] of [
    ["Ide Ruangan", "/inspirasi"],
    ["Lokasi Usaha", "/showroom"],
    ["Pesan Kustom", "/custom-order"],
  ]) {
    if (path !== "/inspirasi")
      await nav.getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(
      nav.getByRole("link", { name: label, exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: label, exact: true })).toHaveCSS(
      "background-color",
      "rgb(40, 42, 36)",
    );
    await expect(
      nav.getByRole("button", { name: "Produk", exact: true }),
    ).not.toHaveAttribute("aria-current", "page");
  }
  await page.goto("/katalog?category=Rak%20buku");
  await expect(
    nav.getByRole("button", { name: "Produk", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.goto("/produk/senada");
  await expect(
    nav.getByRole("button", { name: "Produk", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.goto("/");
  await expect(nav.locator('[aria-current="page"]')).toHaveCount(0);
});
test("catalog sort menu supports keyboard selection, dismissal and mobile layout", async ({
  page,
}) => {
  await page.goto("/katalog?category=Rak%20buku");
  const trigger = page.getByRole("button", {
    name: "Urutkan: Relevansi",
    exact: true,
  });
  await trigger.click();
  const menu = page.getByRole("menu", { name: "Urutkan produk" });
  await expect(
    menu.getByRole("menuitemradio", { name: /Relevansi/ }),
  ).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/sort=price-up/);
  await expect(
    page.getByRole("button", { name: "Urutkan: Harga terendah", exact: true }),
  ).toBeFocused();
  await page
    .getByRole("button", { name: "Urutkan: Harga terendah", exact: true })
    .click();
  await expect(
    menu.getByRole("menuitemradio", { name: /Harga terendah/ }),
  ).toHaveAttribute("aria-checked", "true");
  await expect(menu).toHaveCSS("opacity", "1");
  await page.screenshot({ path: "docs/evidence/catalog-sort-desktop.png" });
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(audit.violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(menu).not.toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .getByRole("button", { name: "Urutkan: Harga terendah", exact: true })
    .click();
  await expect(menu).toBeVisible();
  expect((await menu.boundingBox())!.x).toBeGreaterThanOrEqual(0);
  await menu.getByRole("menuitemradio", { name: /Harga tertinggi/ }).click();
  await expect(page).toHaveURL(/sort=price-down/);
});
test("motion accents track navigation and give CTA feedback without moving hit targets", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Navigasi utama" });
  await nav.getByRole("link", { name: "Ide Ruangan", exact: true }).hover();
  await expect(nav).toHaveAttribute("data-tracking", "true");
  const firstX = await nav.evaluate((el) =>
    el.style.getPropertyValue("--nav-x"),
  );
  await nav.getByRole("link", { name: "Lokasi Usaha", exact: true }).hover();
  await expect
    .poll(() => nav.evaluate((el) => el.style.getPropertyValue("--nav-x")))
    .not.toBe(firstX);
  const cta = page.locator(".cinema-copy.is-current .button");
  await cta.hover();
  await expect
    .poll(() =>
      cta.evaluate((el) => getComputedStyle(el, "::before").transform),
    )
    .toBe("matrix(1, 0, 0, 1, 0, 0)");
  await expect(cta).toHaveCSS("color", "rgb(255, 255, 255)");
  await page.screenshot({ path: "docs/evidence/motion-cta-desktop.png" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(nav).not.toHaveAttribute("data-tracking", "true");
  await expect
    .poll(() =>
      cta.evaluate((el) => getComputedStyle(el, "::before").transitionDuration),
    )
    .toBe("0s");
});
test("product loop advances and recycles cards without a blank seam", async ({
  page,
}) => {
  await page.goto("/");
  const rail = page.getByRole("region", {
    name: "Pilihan furniture",
    exact: true,
  });
  await rail.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await expect(rail).toHaveClass(/is-looping/);
  await expect
    .poll(() => rail.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(10);
  const nextTitle = await rail.locator(".product-info h3").nth(1).textContent();
  await rail.evaluate((el) => {
    const card = el.firstElementChild!;
    el.scrollLeft =
      card.getBoundingClientRect().width +
      parseFloat(getComputedStyle(el).columnGap) -
      2;
  });
  await expect(rail.locator(".product-info h3").first()).toHaveText(nextTitle!);
  expect(await rail.evaluate((el) => el.scrollLeft)).toBeLessThan(100);
  await page
    .getByRole("button", { name: "Jeda otomatis Pilihan furniture" })
    .click();
  await expect(
    page.getByRole("button", { name: "Putar otomatis Pilihan furniture" }),
  ).toHaveAttribute("aria-pressed", "true");
  const stationary = await rail.evaluate(async (el) => {
    const before = el.scrollLeft;
    await new Promise((resolve) => setTimeout(resolve, 250));
    return el.scrollLeft === before;
  });
  expect(stationary).toBe(true);
});
test("header follows scrolling with a translucent surface on desktop and mobile", async ({
  page,
}) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const header = page.locator("#storefront-shell > header");
    await page.evaluate(() => window.scrollTo(0, 1000));
    await expect(header).toHaveClass(/is-scrolled/);
    expect((await header.boundingBox())!.y).toBe(0);
    await expect
      .poll(() =>
        header.evaluate(
          (el) => getComputedStyle(el, "::before").backgroundColor,
        ),
      )
      .toBe("rgba(250, 249, 245, 0.76)");
    await page.screenshot({ path: `docs/evidence/sticky-header-${width}.png` });
    await page
      .getByRole("button", { name: "Cari produk", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(900);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(header).not.toHaveClass(/is-scrolled/);
  }
});
test("collection fade reverses in place when the pointer returns", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: "Produk", exact: true }).hover();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveCSS("opacity", "1");
  const otherNav = dialog
    .getByRole("navigation", { name: "Navigasi panel" })
    .getByRole("link", { name: "Ide Ruangan", exact: true });
  await otherNav.hover();
  await expect
    .poll(() =>
      dialog.evaluate(
        (el) =>
          el
            .getAnimations()
            .find(
              (a) =>
                a.effect instanceof KeyframeEffect && a.effect.target === el,
            )?.playbackRate,
      ),
    )
    .toBe(-1);
  const content = await dialog.locator(".explore-content").boundingBox();
  await page.mouse.move(content!.x + 20, content!.y + 50);
  await expect(dialog).toHaveCSS("opacity", "1");
  await expect(dialog).toBeVisible();
  await expect
    .poll(() =>
      dialog.evaluate(
        (el) =>
          el
            .getAnimations()
            .find(
              (a) =>
                a.effect instanceof KeyframeEffect && a.effect.target === el,
            )?.playbackRate,
      ),
    )
    .toBe(1);
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.body.style.overflow))
    .not.toBe("hidden");
});
test("panel text stays stable during expansion and stationary pointer does not switch panels", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const first = page.locator(".design-panel").first();
  await first.hover({ position: { x: 40, y: 120 } });
  await expect(first.getByRole("button")).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  const samples = await first.evaluate(async (el) => {
    const frames: { panel: number; copy: number; active: boolean }[] = [];
    const start = performance.now();
    await new Promise<void>((resolve) => {
      function frame() {
        frames.push({
          panel: el.getBoundingClientRect().width,
          copy: el.querySelector(".design-panel-copy")!.getBoundingClientRect()
            .width,
          active: el.classList.contains("is-active"),
        });
        if (performance.now() - start < 900) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
    return frames;
  });
  expect(samples.every((s) => s.active)).toBe(true);
  expect(
    Math.max(...samples.map((s) => s.copy)) -
      Math.min(...samples.map((s) => s.copy)),
  ).toBeLessThan(1);
  expect(samples.at(-1)!.panel).toBeGreaterThan(samples[0].panel);
});
test("cursor opens collection and expands stories with keyboard and touch alternatives", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: "Produk", exact: true }).hover();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("link", { name: "Rak buku", exact: true }).hover();
  await expect(dialog).toBeVisible();
  await dialog
    .getByRole("navigation", { name: "Navigasi panel" })
    .getByRole("link", { name: "Ide Ruangan", exact: true })
    .hover();
  await expect(dialog).not.toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  const panels = page.locator(".design-panel");
  await panels.first().hover();
  await expect(panels.first().getByRole("button")).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect
    .poll(async () => {
      const first = await panels.first().boundingBox();
      const last = await panels.last().boundingBox();
      return first!.width / last!.width;
    })
    .toBeGreaterThan(4);
  await panels.first().getByRole("button").focus();
  await page.keyboard.press("ArrowRight");
  await expect(panels.nth(1).getByRole("button")).toBeFocused();
  await expect(panels.nth(1).getByRole("link")).toBeVisible();
  await page
    .locator(".design-stories")
    .screenshot({ path: "docs/evidence/revision-05-stories-desktop.png" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await panels
    .nth(2)
    .getByRole("button")
    .click({ position: { x: 30, y: 25 } });
  await expect(panels.nth(2).getByRole("button")).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect(panels.nth(2).getByRole("link")).toHaveAttribute(
    "href",
    "/produk/sampel",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page
    .locator(".design-stories")
    .screenshot({ path: "docs/evidence/revision-05-stories-mobile.png" });
});
test("fullscreen menu and search switch without leaking focus or page scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Produk", exact: true });
  const navBefore = await page
    .getByRole("navigation", { name: "Navigasi utama" })
    .boundingBox();
  await trigger.click();
  const dialog = page.getByRole("dialog");
  const navAfter = await dialog
    .getByRole("navigation", { name: "Navigasi panel" })
    .boundingBox();
  expect(Math.abs(navBefore!.x - navAfter!.x)).toBeLessThan(1);
  expect(Math.abs(navBefore!.y - navAfter!.y)).toBeLessThan(1);
  expect(Math.abs(navBefore!.width - navAfter!.width)).toBeLessThan(1);
  await expect(
    dialog.getByRole("heading", { name: "Penyimpanan", exact: true }),
  ).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.body.style.overflow))
    .toBe("hidden");
  await expect(dialog).toHaveCSS("width", "1440px");
  await expect(dialog.locator(".explore-promo img")).toBeVisible();
  await dialog
    .locator(".explore-promo img")
    .evaluate((el: HTMLImageElement) => el.decode());
  await page.screenshot({ path: "docs/evidence/revision-04-menu-desktop.png" });
  const menuAudit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(menuAudit.violations.map((v) => v.id)).toEqual([]);
  await dialog.getByRole("button", { name: "Buka pencarian" }).click();
  const input = dialog.getByRole("textbox", { name: "Cari produk" });
  await expect(input).toBeFocused();
  await expect(
    dialog.getByRole("heading", { name: "Mungkin Anda suka" }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Cari", exact: true }),
  ).toBeDisabled();
  for (const img of await dialog.locator(".explore-product-image img").all())
    await img.evaluate((el: HTMLImageElement) => el.decode());
  await page.screenshot({
    path: "docs/evidence/revision-04-search-desktop.png",
  });
  await input.fill("senada");
  await expect(
    dialog
      .locator(".explore-products")
      .getByRole("heading", { name: "Rak Senada", exact: true }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Hapus pencarian" }).click();
  await expect(input).toHaveValue("");
  await dialog.getByRole("button", { name: "Produk", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await expect
    .poll(() => page.evaluate(() => document.body.style.overflow))
    .not.toBe("hidden");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Cari produk", exact: true }).click();
  await expect(
    dialog.getByRole("textbox", { name: "Cari produk" }),
  ).toBeFocused();
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await page.screenshot({
    path: "docs/evidence/revision-04-search-mobile.png",
  });
});
test("product rail, room hotspot and card color connect to configurator", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const rail = page.getByRole("region", {
    name: "Pilihan furniture",
    exact: true,
  });
  await expect(
    page.getByRole("button", { name: "Pilihan furniture sebelumnya" }),
  ).toBeDisabled();
  await rail.focus();
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(() => rail.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(100);
  await expect(
    page.getByRole("button", { name: "Pilihan furniture sebelumnya" }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: "Lihat rak dalam inspirasi ini" })
    .click();
  await expect(
    page.getByRole("link", { name: "Buat rancangan serupa" }),
  ).toHaveAttribute("href", "/produk/senada");
  await rail
    .getByRole("button", { name: "Rak Senada warna zaitun", exact: true })
    .click();
  await rail
    .getByRole("link", { name: "Personalisasi Rak Senada", exact: true })
    .click();
  await expect(page).toHaveURL(/color=zaitun/);
  await expect(page.locator(".preview-art svg")).toHaveAttribute(
    "aria-label",
    /warna zaitun/,
  );
  await page.getByRole("button", { name: "Foto konsep", exact: true }).click();
  await expect(page.locator(".config-concept-photo")).toBeVisible();
  await page
    .getByRole("button", { name: "Rancangan Anda", exact: true })
    .click();
  await expect(page.locator(".preview-art svg")).toHaveAttribute(
    "aria-label",
    /warna zaitun/,
  );
});
test("interactive color preview supports keyboard and reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const color = page.getByRole("button", {
    name: "Coba warna zaitun",
    exact: true,
  });
  await color.focus();
  await page.keyboard.press("Enter");
  await expect(color).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".live-color-preview svg")).toHaveAttribute(
    "aria-label",
    /warna zaitun/,
  );
  await expect(
    page.getByRole("link", { name: "Jelajahi koleksi zaitun" }),
  ).toHaveAttribute("href", "/katalog?color=zaitun");
  expect(
    await page
      .locator(".studio-home")
      .evaluate(
        (el) =>
          el
            .getAnimations({ subtree: true })
            .filter((a) => a.playState === "running").length,
      ),
  ).toBe(0);
  await page.getByRole("button", { name: "Lihat foto konsep" }).click();
  await expect(page.locator(".studio-color-art > img")).toBeVisible();
  await expect(color).toHaveAttribute("aria-pressed", "false");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("button", { name: "Tampilkan adegan 2" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Lebih dari menyimpan.",
  );
  await expect(
    page.getByRole("button", { name: "Putar pergantian adegan" }),
  ).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(
    page.getByRole("button", { name: "Putar pergantian adegan" }),
  ).toHaveCount(0);
});
test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  runtimeErrors.set(page, errors);
  page.on("pageerror", (e) => errors.push(e.message));
});
test.afterEach(async ({ page }) => {
  expect(runtimeErrors.get(page)).toEqual([]);
});
test("3D loads and manual diagram fallback stays usable", async ({ page }) => {
  await page.goto("/produk/senada");
  await page.getByRole("button", { name: "Lihat 3D", exact: true }).click();
  await expect(page.locator(".scene3d canvas")).toBeVisible();
  await page.screenshot({ path: "test-results/configurator-3d.png" });
  await page.getByRole("button", { name: "Diagram 2D", exact: true }).click();
  await expect(
    page.getByRole("button", { name: /Tambah ke keranjang/ }),
  ).toBeEnabled();
});
test("unavailable WebGL falls back without preventing ordering", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (name: string, ...args: any[]) {
        if (name.includes("webgl")) return null;
        return (original as any).call(this, name, ...args);
      },
    });
  });
  await page.goto("/produk/senada");
  await page.getByRole("button", { name: "Lihat 3D", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "3D tidak tersedia" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Tambah ke keranjang/ }),
  ).toBeEnabled();
  await expect(page.locator(".preview-art svg")).toBeVisible();
});
test("accessibility home, catalog, configurator and dialog", async ({
  page,
}) => {
  for (const path of ["/", "/katalog", "/produk/senada"]) {
    await page.goto(path);
    if (path.startsWith("/produk"))
      await expect(
        page.getByRole("button", { name: /Tambah ke keranjang/ }),
      ).toBeEnabled();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(
      results.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
  }
  await page.getByRole("button", { name: "Cari produk", exact: true }).click();
  // Audit the settled surface rather than the translucent opening frames.
  await expect(page.getByRole("dialog")).toHaveCSS("opacity", "1");
  await expect(page.locator(".explore-content")).toHaveCSS("opacity", "1");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    results.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => ({
        target: n.target,
        summary: n.failureSummary,
      })),
    })),
  ).toEqual([]);
});
test("configure, save, cart, checkout and verified sandbox payment", async ({
  page,
}) => {
  await page.goto("/produk/senada");
  await expect(
    page.getByRole("heading", { name: "Rak Senada", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Tambah ke keranjang/ }),
  ).toBeEnabled();
  await page
    .getByRole("spinbutton", { name: "Lebar cm", exact: true })
    .fill("200");
  await expect(
    page.getByRole("button", { name: /Tambah ke keranjang/ }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "♡ Simpan desain" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Rancangan tersimpan" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Tambah ke keranjang/ }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "ditambahkan" }),
  ).toBeVisible();
  await page.goto("/keranjang");
  await expect(page.getByText("200 × 160 × 32 cm")).toBeVisible();
  await page.getByRole("link", { name: /Lanjut checkout/ }).click();
  await page.getByLabel("Nama penerima").fill("Pembeli Demo");
  await page.getByLabel("Email", { exact: true }).fill("buyer@example.invalid");
  await page.getByLabel("Alamat", { exact: true }).fill("Jalan Uji 123");
  await page.getByLabel("Kota", { exact: true }).fill("Kota Demo");
  await page.getByLabel(/Kode pos/).fill("12345");
  await page.getByRole("checkbox", { name: /Saya memahami/ }).check();
  await page.getByRole("button", { name: /Buat pesanan demo/ }).click();
  await expect(page).toHaveURL(/pesanan/);
  await expect(
    page.getByRole("button", { name: "Uji paid", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Uji paid", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Pembayaran demo diterima." }),
  ).toBeVisible();
});
test("URL filters, search empty state and Escape focus", async ({ page }) => {
  await page.goto("/katalog?category=Sofa");
  await expect(page.locator(".product-card")).toHaveCount(2);
  await page.reload();
  await expect(page.locator(".product-card")).toHaveCount(2);
  await page.getByRole("button", { name: "Cari produk", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Cari produk", exact: true })
    .fill("zzzzzz");
  await expect(
    page.getByText("Tidak ada hasil. Coba kata lain."),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "Cari produk", exact: true }),
  ).toBeFocused();
});
for (const width of [360, 390, 768, 1024, 1440])
  test(`responsive ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    for (const route of ["/", "/katalog", "/produk/senada", "/checkout"]) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      if (route.startsWith("/produk"))
        await expect(
          page.getByRole("button", { name: /Tambah ke keranjang/ }),
        ).toBeEnabled();
      const sizes = await page.evaluate(() => ({
        body: document.documentElement.scrollWidth,
        viewport: innerWidth,
      }));
      expect(sizes.body).toBeLessThanOrEqual(sizes.viewport + 1);
      if (route === "/") {
        await page.emulateMedia({ reducedMotion: "reduce" });
        for (const img of await page
          .locator(".family-card img, .room-photo > img, .journal-image img")
          .all()) {
          await img.scrollIntoViewIfNeeded();
          await img.evaluate((el: HTMLImageElement) => el.decode());
        }
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({
          path: `docs/evidence/revision-03-hero-${width}.png`,
        });
      }
      await page.screenshot({
        path: `test-results/visual-${width}-${route.replaceAll("/", "-") || "home"}.png`,
        fullPage: true,
      });
    }
    if (width < 768) {
      await page.goto("/");
      await page.getByRole("button", { name: "Buka menu" }).click();
      await page.getByRole("button", { name: "Produk" }).click();
      await expect(
        page
          .getByRole("dialog")
          .getByRole("link", { name: "Rak buku", exact: true }),
      ).toBeVisible();
      await page.getByRole("button", { name: "← Kembali" }).click();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).not.toBeVisible();
    }
  });
