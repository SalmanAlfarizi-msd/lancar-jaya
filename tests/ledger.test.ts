import { test } from "node:test";
import assert from "node:assert/strict";
import { createDatabase } from "../apps/api/db";
import { Service } from "../apps/api/service";
import { products } from "../packages/domain/seed";
import { defaultConfig } from "../packages/domain";
test("gift issue, atomic debit, failed payment release, coupon single-use and transaction rollback", async () => {
  const db = await createDatabase();
  try {
    const owner = { owner: "gift-owner", role: "customer" },
      contact = {
        name: "Demo",
        email: "demo@example.invalid",
        address: "Alamat demo",
        city: "Kota Demo",
        postcode: "12345",
      };
    const call = (method: string, path: string, body: any = {}, key?: string) =>
      db.transaction((tx) =>
        new Service(tx as unknown as typeof db).handle(
          method,
          path,
          body,
          new URLSearchParams(),
          owner,
          key,
        ),
      );
    const add = async (productId: string, key: string) => {
      const product = products.find((p) => p.id === productId)!;
      const quote = await call("POST", "quotes", {
        configuration: defaultConfig(product),
      });
      return call(
        "POST",
        "cart/items",
        {
          quoteId: quote.id,
          configurationHash: quote.configurationHash,
          quantity: 1,
        },
        key,
      );
    };
    await add("hadiah", "gift-add");
    const giftOrder = await call(
      "POST",
      "checkout",
      { contact },
      "gift-checkout",
    );
    const result = await call("POST", "sandbox/payment", {
      orderId: giftOrder.id,
      status: "paid",
      eventId: "issue",
    });
    assert.equal(result.giftCodes.length, 1);
    const code = result.giftCodes[0];
    const cards = await call("GET", "giftcards");
    assert.equal(cards[0].balance, 500000);
    assert.equal(cards[0].codeHash, undefined);
    assert.ok(
      !JSON.stringify(await db.query("SELECT data FROM records")).includes(
        code,
      ),
    );
    await add("senada", "storage-add");
    const totals = await call("POST", "checkout/preview", {
      giftCode: code,
      coupon: "DEMO10",
    });
    assert.equal(totals.giftCredit, 500000);
    assert.equal(totals.discount, 300000);
    const order = await call(
      "POST",
      "checkout",
      {
        contact,
        giftCode: code,
        coupon: "DEMO10",
        expectedTotal: totals.total,
      },
      "storage-checkout",
    );
    assert.equal((await call("GET", "giftcards"))[0].balance, 0);
    await assert.rejects(
      call("POST", "checkout/preview", { giftCode: code }),
      /saldo habis/,
    );
    await call("POST", "sandbox/payment", {
      orderId: order.id,
      status: "failed",
      eventId: "fail",
    });
    assert.equal((await call("GET", "giftcards"))[0].balance, 500000);
    await call("POST", "sandbox/payment", {
      orderId: order.id,
      status: "failed",
      eventId: "fail",
    });
    assert.equal((await call("GET", "giftcards"))[0].balance, 500000);
    await add("senada", "second");
    await assert.rejects(
      call("POST", "checkout/preview", { coupon: "DEMO10" }),
      /sudah digunakan/,
    );
    await assert.rejects(
      call("POST", "checkout", { contact, expectedTotal: 1 }, "mismatch"),
      /Total berubah/,
    );
    assert.equal((await call("GET", "cart")).items.length, 1);
    await assert.rejects(
      db.transaction(async (tx) => {
        await new Service(tx as unknown as typeof db).put("rollback-test", {
          value: 1,
        });
        throw new Error("rollback");
      }),
    );
    assert.equal((await new Service(db).list("rollback-test")).length, 0);
  } finally {
    await db.close();
  }
});
