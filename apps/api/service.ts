import {
  randomUUID,
  randomBytes,
  createHash,
  createHmac,
  timingSafeEqual,
} from "node:crypto";
import type { Database } from "./db";
import {
  validateConfig as validateDomainConfig,
  calculatePrice,
  defaultConfig,
  Product,
} from "../../packages/domain";
import { z } from "zod";
import { customOrders } from "./custom-orders";
import { commerce } from "./commerce";
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code = "INVALID_REQUEST",
  ) {
    super(message);
  }
}
export type Identity = { owner: string; role: string };
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const email = z.email().max(200);
const text = z.string().trim().min(2).max(2000);
function validateConfig(value: unknown) {
  try {
    return validateDomainConfig(value);
  } catch (e) {
    if (e instanceof z.ZodError) throw e;
    throw new ApiError(400, (e as Error).message, "INVALID_CONFIGURATION");
  }
}
export class Service {
  constructor(public db: Database) {}
  async list(kind: string, owner?: string) {
    const r = await this.db.query<any>(
      "SELECT id,data,version,created_at FROM records WHERE kind=$1" +
        (owner ? " AND owner=$2" : "") +
        " ORDER BY created_at DESC",
      owner ? [kind, owner] : [kind],
    );
    return r.rows.map((r) => ({
      ...r.data,
      id: r.id,
      version: r.version,
      createdAt: r.created_at,
    }));
  }
  async get(kind: string, id: string, owner?: string) {
    const r = await this.db.query<any>(
      "SELECT data,owner,version FROM records WHERE kind=$1 AND id=$2",
      [kind, id],
    );
    if (!r.rows[0] || (owner && r.rows[0].owner !== owner))
      throw new ApiError(404, "Data tidak ditemukan.", "NOT_FOUND");
    return { ...r.rows[0].data, id, version: r.rows[0].version };
  }
  async put(
    kind: string,
    data: any,
    owner?: string,
    id: string = randomUUID(),
  ) {
    await this.db.query(
      "INSERT INTO records(kind,id,owner,data) VALUES($1,$2,$3,$4)",
      [kind, id, owner || null, JSON.stringify(data)],
    );
    return { ...data, id, version: 1 };
  }
  async update(
    kind: string,
    id: string,
    data: any,
    owner?: string,
    version?: number,
  ) {
    const old = await this.get(kind, id, owner);
    const r = await this.db.query(
      "UPDATE records SET data=$1,version=version+1 WHERE kind=$2 AND id=$3 AND version=$4 RETURNING version",
      [JSON.stringify(data), kind, id, version ?? old.version],
    );
    if (!r.rows.length)
      throw new ApiError(
        409,
        "Data berubah. Muat ulang sebelum menyimpan.",
        "VERSION_CONFLICT",
      );
    return { ...data, id, version: (r.rows[0] as any).version };
  }
  async remove(kind: string, id: string, owner: string) {
    await this.get(kind, id, owner);
    await this.db.query(
      "DELETE FROM records WHERE kind=$1 AND id=$2 AND owner=$3",
      [kind, id, owner],
    );
    return { ok: true };
  }
  async session(raw?: string) {
    if (raw) {
      const r = await this.db.query<any>(
        "SELECT owner,role FROM sessions WHERE token=$1 AND expires>now()",
        [hash(raw)],
      );
      if (r.rows[0])
        return { identity: r.rows[0] as Identity, token: raw, fresh: false };
    }
    const token = randomBytes(32).toString("hex"),
      owner = randomUUID();
    await this.db.query(
      "INSERT INTO sessions(token,owner,expires) VALUES($1,$2,now()+interval '7 days')",
      [hash(token), owner],
    );
    return { identity: { owner, role: "guest" }, token, fresh: true };
  }
  async handle(
    method: string,
    path: string,
    b: any,
    q: URLSearchParams,
    i: Identity,
    key?: string,
  ) {
    const { owner, role } = i;
    if (/^(admin\/)?commerce(?:\/|$)/.test(path)) return commerce(this, method, path, b, i);
    if (/^(admin\/)?custom-orders(?:\/|$)/.test(path)) {
      if (method !== "POST" || !key || path.endsWith("/attachments"))
        return customOrders(this, method, path, b, i);
      z.string().min(8).max(200).parse(key);
      const admin = path.startsWith("admin/");
      if (admin && role !== "admin") throw new ApiError(403, "Akses pengelola diperlukan.");
      const orderId = path.replace(/^(admin\/)?custom-orders\/?/, "").split("/")[0];
      if (orderId) await this.get("customOrder", orderId, admin ? undefined : owner);
      // HTTP mutations run inside one database transaction in main.ts. Cache and
      // business changes commit together; namespace keys by role and operation.
      const cacheKey = `custom:${role}:${method}:${path}:${key}`;
      const canonical = (v: any): any => Array.isArray(v) ? v.map(canonical)
        : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canonical(v[k])])) : v;
      const fingerprint = hash(JSON.stringify(canonical(b)));
      const cached = await this.db.query<any>("SELECT response FROM idempotency WHERE owner=$1 AND key=$2", [owner, cacheKey]);
      if (cached.rows.length) {
        const entry = cached.rows[0].response;
        if (entry.fingerprint !== fingerprint)
          throw new ApiError(409, "Kunci permintaan sudah digunakan untuk data berbeda.", "IDEMPOTENCY_CONFLICT");
        // Recheck ownership even for creation replays (e.g. after account transfer).
        await this.get("customOrder", entry.result.id, admin ? undefined : owner);
        return entry.result;
      }
      const result = await customOrders(this, method, path, b, i);
      await this.db.query("INSERT INTO idempotency(owner,key,response) VALUES($1,$2,$3)", [owner, cacheKey, JSON.stringify({ fingerprint, result })]);
      return result;
    }
    if (method === "GET" && path === "health")
      return { ok: true, mode: "sandbox", database: "PostgreSQL/PGlite" };
    if (method === "GET" && ["catalog", "search"].includes(path)) {
      let all: Product[] = await this.list("product");
      all = all
        .filter((p) => p.active)
        .map((p) => ({ ...p, price: p.verified && p.confirmedPrice ? p.confirmedPrice : calculatePrice(defaultConfig(p)).total }));
      const facets = { categories: [...new Set(all.map((p) => p.category))] };
      const query = (q.get("q") || "").trim().toLowerCase();
      const items = all.filter(
        (p) =>
          (!q.get("category") || p.category === q.get("category")) &&
          (!q.get("color") || p.colorId === q.get("color")) &&
          (!q.get("material") || p.materialId === q.get("material")) &&
          (!query ||
            [p.name, p.category, p.materialId, p.colorId, p.id]
              .join(" ")
              .toLowerCase()
              .includes(query)),
      );
      const sort = q.get("sort");
      items.sort(
        sort === "price-up"
          ? (a, b) => a.price - b.price
          : sort === "price-down"
            ? (a, b) => b.price - a.price
            : (a, b) => a.name.localeCompare(b.name),
      );
      const total = items.length,
        offset = Math.max(0, Number(q.get("cursor")) || 0),
        limit = Math.min(12, Math.max(1, Number(q.get("limit")) || 8));
      return {
        items: items.slice(offset, offset + limit),
        total,
        facets,
        nextCursor: offset + limit < total ? String(offset + limit) : null,
      };
    }
    if (method === "GET" && path.startsWith("products/")) {
      const p = await this.get("product", path.split("/")[1]);
      if (!p.active) throw new ApiError(404, "Produk tidak tersedia.", "NOT_FOUND");
      return { ...p, price: p.verified && p.confirmedPrice ? p.confirmedPrice : calculatePrice(defaultConfig(p)).total };
    }
    if (method === "GET" && path.startsWith("pages/"))
      return this.get("page", path.split("/")[1]);
    if (method === "GET" && path === "session")
      return { owner, role, mode: "sandbox" };
    if (method === "POST" && path === "auth/sandbox") {
      const name = text.parse(b.name);
      await this.db.query(
        "UPDATE sessions SET role='customer' WHERE owner=$1",
        [owner],
      );
      await this.put("profile", { name, demo: true }, owner);
      return { ok: true, role: "customer" };
    }
    if (method === "POST" && path === "auth/admin") {
      const secret = process.env.ADMIN_KEY;
      if (
        !secret ||
        secret.length < 32 ||
        typeof b.key !== "string" ||
        !timingSafeEqual(Buffer.from(hash(b.key)), Buffer.from(hash(secret)))
      )
        throw new ApiError(
          403,
          "Akses staf tidak tersedia atau kunci tidak cocok.",
          "FORBIDDEN",
        );
      await this.db.query("UPDATE sessions SET role='admin' WHERE owner=$1", [
        owner,
      ]);
      return { ok: true, role: "admin" };
    }
    if (method === "POST" && path === "auth/logout") {
      await this.db.query("DELETE FROM sessions WHERE owner=$1", [owner]);
      return { ok: true };
    }
    if (
      method === "POST" &&
      ["configurations/validate", "quotes"].includes(path)
    ) {
      const config = validateConfig(b.configuration);
      const product = await this.get("product", config.productId);
      if (!product.active || product.kind !== config.kind)
        throw new ApiError(
          400,
          "Produk tidak tersedia atau jenis konfigurasi salah.",
        );
      if (path.includes("validate"))
        return {
          configuration: config,
          warnings: ["Aturan demo; perlu validasi produksi."],
        };
      const breakdown = calculatePrice(config);
      const ready = product.verified && product.saleMode === "ready";
      if (ready) {
        if (!product.stock) throw new ApiError(409, "Stok produk ini habis.");
        if (JSON.stringify(validateConfig(defaultConfig(product))) !== JSON.stringify(config)) throw new ApiError(409, "Harga siap jual berlaku untuk ukuran dan konfigurasi standar. Gunakan Pesan Kustom untuk perubahan desain.");
        breakdown.total = product.confirmedPrice;
      }
      return this.put(
        "quote",
        {
          configuration: config,
          configurationHash: hash(JSON.stringify(config)),
          breakdown,
          total: breakdown.total,
          currency: "IDR",
          expiresAt: Date.now() + 15 * 60 * 1000,
          priceVersion: ready ? "confirmed-ready" : breakdown.version,
        },
        owner,
      );
    }
    if (method === "GET" && path === "designs")
      return this.list("design", owner);
    if (method === "POST" && path === "designs")
      return this.put(
        "design",
        {
          name: text.parse(b.name),
          configuration: validateConfig(b.configuration),
        },
        owner,
      );
    if (method === "PATCH" && path.startsWith("designs/"))
      return this.update(
        "design",
        path.split("/")[1],
        {
          name: text.parse(b.name),
          configuration: validateConfig(b.configuration),
        },
        owner,
        z.number().int().parse(b.expectedVersion),
      );
    if (method === "GET" && path.startsWith("designs/"))
      return this.get("design", path.split("/")[1], owner);
    if (method === "POST" && path === "shares") {
      const design = await this.get(
        "design",
        z.string().parse(b.designId),
        owner,
      );
      return this.put("share", { configuration: design.configuration });
    }
    if (method === "GET" && path.startsWith("shares/"))
      return this.get("share", path.split("/")[1]);
    if (method === "GET" && path === "wishlist")
      return this.list("wishlist", owner);
    if (method === "POST" && path === "wishlist") {
      const p = await this.get("product", z.string().parse(b.productId));
      const id = hash(owner + ":" + p.id);
      const existing = (await this.list("wishlist", owner)).find(
        (w) => w.id === id,
      );
      if (existing) return existing;
      return this.put("wishlist", { productId: p.id }, owner, id);
    }
    if (method === "DELETE" && path.startsWith("wishlist/"))
      return this.remove("wishlist", path.split("/")[1], owner);
    if (method === "GET" && path === "cart") return this.cart(owner);
    if (method === "POST" && path === "checkout/preview")
      return this.checkoutTotals(owner, b);
    if (method === "GET" && path === "giftcards")
      return (await this.list("giftcard", owner)).map(
        ({ codeHash: _codeHash, ...card }) => card,
      );
    if (method === "POST" && path === "cart/items") {
      if (!key || key.length > 100)
        throw new ApiError(400, "Idempotency-Key wajib.");
      const found = await this.db.query<any>(
        "SELECT response FROM idempotency WHERE owner=$1 AND key=$2",
        [owner, key],
      );
      if (found.rows[0]) return found.rows[0].response;
      const quote = await this.get("quote", z.string().parse(b.quoteId), owner);
      if (quote.expiresAt < Date.now())
        throw new ApiError(
          409,
          "Penawaran kedaluwarsa. Hitung harga kembali.",
          "QUOTE_EXPIRED",
        );
      const quantity = z.number().int().min(1).max(10).parse(b.quantity);
      if (b.configurationHash !== quote.configurationHash)
        throw new ApiError(409, "Konfigurasi berubah. Hitung harga kembali.");
      const result = await this.put("cartItem", { quote, quantity }, owner);
      await this.db.query(
        "INSERT INTO idempotency(owner,key,response) VALUES($1,$2,$3)",
        [owner, key, JSON.stringify(result)],
      );
      return result;
    }
    if (
      ["PATCH", "DELETE"].includes(method) &&
      path.startsWith("cart/items/")
    ) {
      const id = path.split("/")[2];
      if (method === "DELETE") return this.remove("cartItem", id, owner);
      const old = await this.get("cartItem", id, owner);
      return this.update(
        "cartItem",
        id,
        {
          quote: old.quote,
          quantity: z.number().int().min(1).max(10).parse(b.quantity),
        },
        owner,
      );
    }
    if (method === "POST" && path === "checkout") {
      if (!key) throw new ApiError(400, "Idempotency-Key wajib.");
      const found = await this.db.query<any>(
        "SELECT response FROM idempotency WHERE owner=$1 AND key=$2",
        [owner, key],
      );
      if (found.rows[0]) return found.rows[0].response;
      const contact = z
        .object({
          name: text,
          email,
          address: text,
          city: text,
          postcode: z.string().regex(/^\d{5}$/),
          notes: z.string().max(1000).default(""),
        })
        .parse(b.contact);
      const cart = await this.cart(owner);
      if (!cart.items.length)
        throw new ApiError(400, "Keranjang masih kosong.");
      const reservations = new Map<string, number>();
      for (const item of cart.items) {
        if (item.quote.expiresAt < Date.now())
          throw new ApiError(
            409,
            "Penawaran di keranjang kedaluwarsa. Konfigurasikan dan tambahkan ulang.",
            "QUOTE_EXPIRED",
          );
        const p = await this.get("product", item.quote.configuration.productId);
        if (!p.active) throw new ApiError(409, "Produk tidak lagi tersedia.");
        if (p.verified && p.saleMode === "ready") {
          const count = (reservations.get(p.id) || 0) + item.quantity;
          if (count > p.stock) throw new ApiError(409,"Stok produk tidak mencukupi.");
          if (item.quote.priceVersion !== "confirmed-ready" || item.quote.total !== p.confirmedPrice) throw new ApiError(409,"Harga produk berubah. Tambahkan produk ke keranjang kembali.");
          reservations.set(p.id,count);
        }
      }
      const totals = await this.checkoutTotals(owner, b);
      if (b.expectedTotal !== undefined && b.expectedTotal !== totals.total)
        throw new ApiError(
          409,
          "Total berubah. Tinjau kembali harga.",
          "TOTAL_CHANGED",
        );
      for (const [id, quantity] of reservations) {
        const product = await this.get("product", id);
        await this.update("product",id,{...product,stock:product.stock-quantity});
      }
      const order = await this.put(
        "order",
        {
          contact,
          items: cart.items,
          ...totals,
          currency: "IDR",
          status: "pending",
          mode: "sandbox",
          history: [{ status: "pending", at: new Date().toISOString() }],
          expiresAt: Date.now() + 30 * 60 * 1000,
        },
        owner,
      );
      if (totals.coupon)
        await this.put(
          "redemption",
          { orderId: order.id, coupon: totals.coupon },
          owner,
          hash(owner + totals.coupon),
        );
      if (totals.giftCardId) {
        const gift = await this.get("giftcard", totals.giftCardId);
        await this.update("giftcard", gift.id, {
          ...gift,
          balance: gift.balance - totals.giftCredit,
        });
        await this.put(
          "giftLedger",
          {
            cardId: gift.id,
            orderId: order.id,
            amount: -totals.giftCredit,
            reason: "reserve",
          },
          owner,
        );
      }
      await this.db.query(
        "DELETE FROM records WHERE kind='cartItem' AND owner=$1",
        [owner],
      );
      await this.db.query(
        "INSERT INTO idempotency(owner,key,response) VALUES($1,$2,$3)",
        [owner, key, JSON.stringify(order)],
      );
      return order;
    }
    if (method === "GET" && path === "orders") return this.list("order", owner);
    if (method === "GET" && path.startsWith("orders/"))
      return this.get("order", path.split("/")[1], owner);
    if (method === "POST" && path === "sandbox/payment") {
      const order = await this.get("order", z.string().parse(b.orderId), owner);
      const status = z
        .enum(["paid", "failed", "expired", "cancelled", "pending"])
        .parse(b.status);
      return this.paymentEvent({
        eventId: b.eventId || randomUUID(),
        orderId: order.id,
        status,
        amount: order.total,
        currency: order.currency,
      });
    }
    if (method === "GET" && path === "account") {
      const account = await this.db.query("SELECT id FROM customer_accounts WHERE id=$1", [owner]);
      return {
        authenticated: account.rows.length > 0,
        profile: (await this.list("profile", owner))[0] || null,
        designs: await this.list("design", owner),
        orders: await this.list("order", owner),
        tickets: await this.list("ticket", owner),
      };
    }
    if (method === "POST" && path === "tickets") {
      const data = z
        .object({
          name: text,
          email,
          topic: z.enum(["Desain", "Pesanan", "Perakitan", "Retur", "Lainnya"]),
          message: text,
          orderId: z.string().optional(),
        })
        .parse(b);
      if (data.orderId) await this.get("order", data.orderId, owner);
      return this.put("ticket", { ...data, status: "open" }, owner);
    }
    if (method === "POST" && path === "newsletter") {
      const e = email.parse(b.email);
      if (b.consent !== true)
        throw new ApiError(400, "Persetujuan newsletter diperlukan.");
      const id = hash(e.toLowerCase());
      await this.db.query(
        "INSERT INTO records(kind,id,data) VALUES($1,$2,$3) ON CONFLICT(kind,id) DO UPDATE SET data=EXCLUDED.data",
        [
          "consent",
          id,
          JSON.stringify({
            email: e,
            purpose: "newsletter",
            policyVersion: "sandbox-1",
            consent: true,
            at: new Date().toISOString(),
          }),
        ],
      );
      return {
        ok: true,
        message: "Persetujuan tersimpan di sandbox. Tidak ada email dikirim.",
      };
    }
    if (method === "POST" && path === "newsletter/unsubscribe") {
      const id = hash(email.parse(b.email).toLowerCase());
      await this.db.query(
        "DELETE FROM records WHERE kind='consent' AND id=$1",
        [id],
      );
      return { ok: true };
    }
    if (method === "POST" && path === "b2b") {
      const data = z
        .object({ name: text, email, company: text, project: text })
        .parse(b);
      return this.put("b2b", { ...data, status: "review", tier: null }, owner);
    }
    if (path.startsWith("admin")) {
      if (role !== "admin")
        throw new ApiError(403, "Akses khusus staf.", "FORBIDDEN");
      if (method === "GET" && path === "admin")
        return {
          products: await this.list("product"),
          orders: await this.list("order"),
          tickets: await this.list("ticket"),
          applications: await this.list("b2b"),
          pages: await this.list("page"),
          audit: await this.list("audit"),
          production: await this.list("production"),
        };
      if (method === "PATCH" && path.startsWith("admin/products/")) {
        const id = path.split("/")[2],
          old = await this.get("product", id);
        const patch = z
          .object({ name: text, description: text, active: z.boolean() })
          .parse(b);
        const result = await this.update(
          "product",
          id,
          { ...old, ...patch },
          undefined,
          b.expectedVersion,
        );
        await this.put(
          "audit",
          { actor: owner, action: "product.update", target: id },
          owner,
        );
        return result;
      }
      if (method === "PATCH" && path.startsWith("admin/pages/")) {
        const id = path.split("/")[2];
        const result = await this.update(
          "page",
          id,
          z.object({ title: text, eyebrow: text, body: text }).parse(b),
          undefined,
          b.expectedVersion,
        );
        await this.put(
          "audit",
          { actor: owner, action: "page.update", target: id },
          owner,
        );
        return result;
      }
      if (method === "POST" && path === "admin/production") {
        const o = await this.get("order", z.string().parse(b.orderId));
        if (o.status !== "paid")
          throw new ApiError(409, "Pesanan belum dibayar.");
        const existing = (await this.list("production")).find(
          (p) => p.orderId === o.id,
        );
        if (existing) return existing;
        const job = await this.put("production", {
          orderId: o.id,
          status: "review",
          items: o.items.map((x: any) => ({
            configuration: x.quote.configuration,
            quantity: x.quantity,
            breakdown: x.quote.breakdown,
          })),
          note: "BOM estimasi, wajib review manufaktur sebelum pemotongan.",
        });
        await this.put(
          "audit",
          { actor: owner, action: "production.create", target: job.id },
          owner,
        );
        return job;
      }
      if (method === "PATCH" && path.startsWith("admin/tickets/")) {
        const id = path.split("/")[2],
          old = await this.get("ticket", id);
        const result = await this.update("ticket", id, {
          ...old,
          status: z.enum(["open", "resolved"]).parse(b.status),
        });
        await this.put(
          "audit",
          { actor: owner, action: "ticket.update", target: id },
          owner,
        );
        return result;
      }
    }
    throw new ApiError(404, "Endpoint tidak ditemukan.", "NOT_FOUND");
  }
  async cart(owner: string) {
    const items = await this.list("cartItem", owner);
    return {
      items,
      subtotal: items.reduce(
        (s: number, i: any) => s + i.quantity * i.quote.total,
        0,
      ),
      currency: "IDR",
    };
  }
  async checkoutTotals(owner: string, b: any) {
    const cart = await this.cart(owner);
    const shipping =
        cart.items.length &&
        cart.items.every((x: any) => x.quote.configuration.kind === "gift")
          ? 0
          : 150000,
      assembly = b.assembly === true ? 200000 : 0;
    let discount = 0,
      giftCredit = 0,
      giftCardId: string | null = null;
    const coupon =
      typeof b.coupon === "string" ? b.coupon.trim().toUpperCase() : "";
    if (coupon) {
      if (
        coupon !== "DEMO10" ||
        cart.subtotal < 500000 ||
        cart.items.some((x: any) => x.quote.configuration.kind === "gift")
      )
        throw new ApiError(
          400,
          "Kupon tidak valid: DEMO10 minimum Rp500.000, tanpa kartu hadiah.",
        );
      if (
        (await this.list("redemption", owner)).some((r) => r.coupon === coupon)
      )
        throw new ApiError(409, "Kupon sudah digunakan pada sesi ini.");
      discount = Math.min(300000, Math.floor(cart.subtotal * 0.1));
    }
    const beforeGift = cart.subtotal + shipping + assembly - discount;
    const giftCode = typeof b.giftCode === "string" ? b.giftCode.trim() : "";
    if (giftCode) {
      if (cart.items.some((x: any) => x.quote.configuration.kind === "gift"))
        throw new ApiError(
          400,
          "Saldo hadiah tidak dapat membeli kartu hadiah.",
        );
      const result = await this.db.query<any>(
        "SELECT id,data FROM records WHERE kind='giftcard' AND data->>'codeHash'=$1",
        [hash(giftCode)],
      );
      const row = result.rows[0];
      if (!row || row.data.expiresAt < Date.now() || row.data.balance <= 0)
        throw new ApiError(400, "Kode hadiah tidak tersedia atau saldo habis.");
      giftCardId = row.id;
      giftCredit = Math.min(row.data.balance, beforeGift);
    }
    return {
      subtotal: cart.subtotal,
      shipping,
      assembly,
      tax: 0,
      discount,
      coupon: coupon || null,
      giftCredit,
      giftCardId,
      total: beforeGift - giftCredit,
      currency: "IDR",
    };
  }
  async paymentEvent(e: any) {
    const event = z
      .object({
        eventId: z.string().min(1).max(100),
        orderId: z.string(),
        status: z.enum(["paid", "failed", "expired", "pending", "cancelled"]),
        amount: z.number().int(),
        currency: z.literal("IDR"),
      })
      .parse(e);
    const exists = await this.db.query("SELECT id FROM events WHERE id=$1", [
      event.eventId,
    ]);
    if (exists.rows.length) return { ok: true, duplicate: true };
    const order = await this.get("order", event.orderId);
    if (order.total !== event.amount || order.currency !== event.currency)
      throw new ApiError(400, "Jumlah atau mata uang pembayaran salah.");
    if (order.status !== "pending" && event.status !== order.status)
      throw new ApiError(409, "Transisi pembayaran ditolak.");
    if (order.expiresAt < Date.now() && event.status === "paid")
      throw new ApiError(409, "Sesi pembayaran kedaluwarsa.");
    await this.db.query("INSERT INTO events(id,data) VALUES($1,$2)", [
      event.eventId,
      JSON.stringify(event),
    ]);
    const giftCodes: string[] = [];
    if (event.status === "paid" && order.status === "pending")
      for (const item of order.items) {
        if (item.quote.configuration.kind === "gift")
          for (let count = 0; count < item.quantity; count++) {
            const code = "LJ-" + randomBytes(18).toString("hex");
            const gift = await this.put(
              "giftcard",
              {
                codeHash: hash(code),
                balance: item.quote.total,
                currency: "IDR",
                orderId: order.id,
                expiresAt: Date.now() + 365 * 86400000,
              },
              (
                await this.db.query<any>(
                  "SELECT owner FROM records WHERE kind=$1 AND id=$2",
                  ["order", order.id],
                )
              ).rows[0].owner,
            );
            await this.put("giftLedger", {
              cardId: gift.id,
              orderId: order.id,
              amount: item.quote.total,
              reason: "issue",
            });
            giftCodes.push(code);
          }
      }
    if (
      ["failed", "expired", "cancelled"].includes(event.status) &&
      order.status === "pending" &&
      order.giftCardId
    ) {
      const gift = await this.get("giftcard", order.giftCardId);
      await this.update("giftcard", gift.id, {
        ...gift,
        balance: gift.balance + order.giftCredit,
      });
      await this.put("giftLedger", {
        cardId: gift.id,
        orderId: order.id,
        amount: order.giftCredit,
        reason: "release",
      });
    }
    const result = await this.update("order", order.id, {
      ...order,
      status: event.status,
      history: [
        ...order.history,
        { status: event.status, at: new Date().toISOString() },
      ],
    });
    return { ok: true, order: result, giftCodes };
  }
  verifyWebhook(raw: string, signature: string) {
    const secret = process.env.PAYMENT_WEBHOOK_SECRET;
    if (!secret || secret.length < 32) return false;
    const expected = createHmac("sha256", secret).update(raw).digest("hex");
    return (
      signature.length === expected.length &&
      timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
    );
  }
}
