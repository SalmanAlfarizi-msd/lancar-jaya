import { test } from "node:test";
import assert from "node:assert/strict";
import { createDatabase } from "../apps/api/db";
import { Service, Identity } from "../apps/api/service";
import { defaultConfig } from "../packages/domain";
import { products } from "../packages/domain/seed";
test("persistent domain flow, ownership, expiry, duplicate checkout and payment transitions", async () => {
  const db = await createDatabase();
  try {
    const s = new Service(db),
      a: Identity = { owner: "customer-a", role: "customer" },
      b: Identity = { owner: "customer-b", role: "customer" },
      q = new URLSearchParams();
    const call = (
      method: string,
      path: string,
      body: any = {},
      who = a,
      key?: string,
    ) => s.handle(method, path, body, q, who, key);
    const config = defaultConfig(products[0]);
    const quote = await call("POST", "quotes", { configuration: config });
    assert.equal(quote.total, quote.breakdown.total);
    await assert.rejects(call("GET", "admin", {}, a), /Akses/);
    await assert.rejects(
      call(
        "POST",
        "cart/items",
        {
          quoteId: quote.id,
          configurationHash: quote.configurationHash,
          quantity: 1,
        },
        b,
        "wrong",
      ),
      /Data tidak ditemukan/,
    );
    const item = await call(
      "POST",
      "cart/items",
      {
        quoteId: quote.id,
        configurationHash: quote.configurationHash,
        quantity: 2,
      },
      a,
      "add-1",
    );
    const dupe = await call(
      "POST",
      "cart/items",
      {
        quoteId: quote.id,
        configurationHash: quote.configurationHash,
        quantity: 2,
      },
      a,
      "add-1",
    );
    assert.equal(item.id, dupe.id);
    assert.equal((await call("GET", "cart")).items.length, 1);
    await assert.rejects(
      call("PATCH", "cart/items/" + item.id, { quantity: 99 }),
      /Too big/,
    );
    const design = await call("POST", "designs", {
      name: "Uji desain",
      configuration: config,
    });
    assert.deepEqual(
      (await call("GET", "designs/" + design.id)).configuration,
      config,
    );
    await assert.rejects(
      call("GET", "designs/" + design.id, {}, b),
      /Data tidak ditemukan/,
    );
    await assert.rejects(
      call("PATCH", "designs/" + design.id, {
        name: "ubah",
        configuration: config,
        expectedVersion: 9,
      }),
      /Data berubah/,
    );
    const contact = {
      name: "Penguji Demo",
      email: "test@example.invalid",
      address: "Jalan Demo 1",
      city: "Kota Demo",
      postcode: "12345",
      notes: "",
    };
    const order = await call(
      "POST",
      "checkout",
      { contact, assembly: true },
      a,
      "checkout-1",
    );
    assert.equal(order.total, quote.total * 2 + 350000);
    assert.equal(order.status, "pending");
    assert.equal((await call("GET", "cart")).items.length, 0);
    assert.equal(
      (await call("POST", "checkout", { contact }, a, "checkout-1")).id,
      order.id,
    );
    await assert.rejects(
      call("GET", "orders/" + order.id, {}, b),
      /Data tidak ditemukan/,
    );
    await assert.rejects(
      s.paymentEvent({
        eventId: "bad-amount",
        orderId: order.id,
        status: "paid",
        amount: 1,
        currency: "IDR",
      }),
      /Jumlah/,
    );
    const event = {
      eventId: "paid-1",
      orderId: order.id,
      status: "paid",
      amount: order.total,
      currency: "IDR",
    };
    await s.paymentEvent(event);
    assert.equal((await s.paymentEvent(event)).duplicate, true);
    await assert.rejects(
      s.paymentEvent({ ...event, eventId: "reverse", status: "failed" }),
      /Transisi/,
    );
    assert.equal((await call("GET", "orders/" + order.id)).total, order.total);
    await call(
      "PATCH",
      "admin/products/" + products[0].id,
      {
        name: "Nama baru",
        description: "Deskripsi produk berubah",
        active: true,
        expectedVersion: 1,
      },
      { owner: "staff", role: "admin" },
    );
    assert.equal(
      (await call("GET", "orders/" + order.id)).items[0].quote.total,
      quote.total,
    );
    assert.equal((await s.list("audit")).length, 1);
    const expired = await s.put(
      "quote",
      { ...quote, expiresAt: Date.now() - 1 },
      a.owner,
    );
    await assert.rejects(
      call(
        "POST",
        "cart/items",
        {
          quoteId: expired.id,
          configurationHash: expired.configurationHash,
          quantity: 1,
        },
        a,
        "expired",
      ),
      /kedaluwarsa/,
    );
    assert.equal(s.verifyWebhook("{}", "invalid"), false);
    await assert.rejects(
      call("POST", "newsletter", {
        email: "a@example.invalid",
        consent: false,
      }),
      /Persetujuan/,
    );
    await call("POST", "newsletter", {
      email: "a@example.invalid",
      consent: true,
    });
    assert.equal((await s.list("consent")).length, 1);
    await call("POST", "newsletter/unsubscribe", {
      email: "a@example.invalid",
    });
    assert.equal((await s.list("consent")).length, 0);
  } finally {
    await db.close();
  }
});
