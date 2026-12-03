import { test } from "node:test";
import assert from "node:assert/strict";
import { createDatabase } from "../apps/api/db";
import { Service } from "../apps/api/service";
import { emptySpecification, sampleCost } from "../packages/domain/job-order";

test("PRD: transactional retries preserve one request and one offer/decision; keys cannot change payload", async () => {
  const db = await createDatabase();
  const customer = { owner: "prd-customer", role: "guest" };
  const admin = { owner: "prd-manager", role: "admin" };
  const stranger = { owner: "prd-stranger", role: "guest" };
  // Same boundary used by the HTTP controller: each mutation is atomic.
  const call = (path: string, body: any, key: string, who = customer) =>
    db.transaction(tx => new Service(tx as unknown as typeof db).handle("POST", path, body, new URLSearchParams(), who, key));
  const read = (path: string, who = customer) => new Service(db).handle("GET", path, {}, new URLSearchParams(), who);
  try {
    const body = { customer: "Pelanggan uji PRD", specification: emptySpecification, productId: "teduh" };
    const [first, replay] = await Promise.all([call("custom-orders", body, "create-retry"), call("custom-orders", body, "create-retry")]);
    assert.equal(first.id, replay.id);
    assert.equal((await read("custom-orders")).items.length, 1);
    assert.ok(first.createdAt && first.updatedAt);
    assert.equal(first.productSnapshot.id, "teduh");
    assert.equal(first.productSnapshot.dimensions.unit, "mm");
    await assert.rejects(call("custom-orders", { ...body, customer: "Berbeda" }, "create-retry"), /data berbeda/);
    assert.equal((await read("custom-orders")).items.length, 1);
    const reviewed = await call(`admin/custom-orders/${first.id}/start-review`, { version: first.version }, "start-review", admin);
    const review = { version: reviewed.version, costs: sampleCost, internalNote: "RAHASIA_PENGELOLA", publicNote: "Penawaran uji", publish: true, terms: { included: "Bahan dan jasa", excluded: "Biaya pengiriman", estimatedTime: "Dua minggu", timeBasis: "Data uji sintetis" } };
    const [offer, sameOffer] = await Promise.all([
      call(`admin/custom-orders/${first.id}/review`, review, "offer-retry", admin),
      call(`admin/custom-orders/${first.id}/review`, review, "offer-retry", admin),
    ]);
    assert.equal(offer.version, sameOffer.version);
    assert.equal(offer.revisions[0].reviews.length, 1);
    assert.equal(offer.revisions[0].offer.id, sameOffer.revisions[0].offer.id);
    const publicOrder = await read(`custom-orders/${first.id}`);
    assert.equal(publicOrder.revisions[0].offer.currency, "IDR");
    assert.deepEqual(publicOrder.revisions[0].offer.specification, emptySpecification);
    assert.ok(!JSON.stringify(publicOrder).includes("RAHASIA_PENGELOLA"));
    assert.ok(!JSON.stringify(publicOrder).includes("issuedBy"));
    await assert.rejects(call(`admin/custom-orders/${first.id}/review`, review, "offer-retry", customer), /pengelola/);
    await assert.rejects(call(`custom-orders/${first.id}/approve`, { version: offer.version }, "approval-retry", stranger), /tidak ditemukan/);
    const [approved, sameApproval] = await Promise.all([
      call(`custom-orders/${first.id}/approve`, { version: offer.version }, "approval-retry"),
      call(`custom-orders/${first.id}/approve`, { version: offer.version }, "approval-retry"),
    ]);
    assert.equal(approved.version, sameApproval.version);
    assert.equal(approved.history.filter((e: any) => e.action === "approve").length, 1);
    const product = await new Service(db).get("product", "teduh");
    await new Service(db).update("product", "teduh", { ...product, name: "Diubah", active: false });
    await assert.rejects(read("products/teduh"), /tidak tersedia/);
    await assert.rejects(call("custom-orders", body, "another-request"), /tidak tersedia/);
    assert.deepEqual((await read(`custom-orders/${first.id}`)).productSnapshot, first.productSnapshot);
    // Old records without new additive metadata remain readable and unchanged.
    const legacy = await new Service(db).put("customOrder", { customer: "Lama", status: "submitted", revisions: [{ number: 1, specification: emptySpecification, offer: null }] }, customer.owner);
    assert.deepEqual((await read(`custom-orders/${legacy.id}`)).history, []);
    assert.equal((await new Service(db).get("customOrder", legacy.id)).version, 1);
  } finally { await db.close(); }
});

test("PRD: simultaneous competing revisions keep one winner and preserve the old offer", async () => {
  const db = await createDatabase();
  const owner = { owner: "prd-version", role: "guest" };
  const admin = { owner: "prd-admin", role: "admin" };
  const call = (path: string, b: any, key: string, who = owner) => db.transaction(tx => new Service(tx as unknown as typeof db).handle("POST", path, b, new URLSearchParams(), who, key));
  try {
    const o = await call("custom-orders", { customer: "Versi uji", specification: emptySpecification }, "create-order");
    const reviewed = await call(`admin/custom-orders/${o.id}/start-review`, { version: o.version }, "start-review", admin);
    const offered = await call(`admin/custom-orders/${o.id}/review`, { version: reviewed.version, costs: sampleCost, internalNote: "Pemeriksaan", publicNote: "Penawaran", publish: true, terms: { included: "Bahan dan jasa", excluded: "Biaya pengiriman", estimatedTime: "Dua minggu", timeBasis: "Data uji sintetis" } }, "issue-offer", admin);
    const revise = { version: offered.version, specification: { ...emptySpecification, widthCm: 180 }, reason: "Ubah lebar" };
    const results = await Promise.allSettled([call(`custom-orders/${o.id}/revise`, revise, "revision-one"), call(`custom-orders/${o.id}/revise`, { ...revise, reason: "Ubah kedua" }, "revision-two")]);
    assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
    const saved = await new Service(db).get("customOrder", o.id, owner.owner);
    assert.equal(saved.revisions.length, 2);
    assert.deepEqual(saved.revisions[0].offer, offered.revisions[0].offer);
    await assert.rejects(call(`custom-orders/${o.id}/approve`, { version: offered.version }, "stale-approve"), /berubah/);
  } finally { await db.close(); }
});
