import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateJobCost,
  sampleCost,
  emptySpecification,
} from "../packages/domain/job-order";
import { Service, type Identity } from "../apps/api/service";
import { createDatabase } from "../apps/api/db";

test("Job Order Costing matches the draft and independent manual variations", () => {
  const result = calculateJobCost(sampleCost);
  assert.deepEqual(
    [
      result.materials,
      result.labor,
      result.overheadRate,
      result.overhead,
      result.production,
      result.markup,
      result.offer,
    ],
    [2700000, 640000, 5000, 160000, 3500000, 875000, 4375000],
  );
  const revised = structuredClone(sampleCost);
  revised.materials[0].quantity = 0.2; // +Rp600,000
  revised.labor.hours = 40; // +Rp160,000 labor and +Rp40,000 overhead
  assert.equal(calculateJobCost(revised).production, 4300000);
  assert.equal(calculateJobCost(revised).offer, 5375000);
  revised.materials[0].quantity = 0.000000125; // 1.5 rupiah rounds to 2 per line
  assert.equal(calculateJobCost(revised).materialLines[0], 2);
});

test("cost input rejects missing values, invalid units, negative amounts and zero overhead divisor", () => {
  for (const mutate of [
    (c: any) => {
      c.overhead.plannedHours = 0;
    },
    (c: any) => {
      c.materials[0].quantity = -1;
    },
    (c: any) => {
      c.materials[0].priceUnit = "lembar";
    },
    (c: any) => {
      c.materials[0].source = "";
    },
    (c: any) => {
      c.materials[0].date = "bad date";
    },
    (c: any) => {
      c.labor.hours = null;
    },
    (c: any) => {
      c.labor.hourlyRate = -1;
    },
    (c: any) => {
      c.overhead.budget = 2.5;
    },
  ]) {
    const input = structuredClone(sampleCost);
    mutate(input);
    assert.throws(() => calculateJobCost(input));
  }
});

test("custom orders persist revision snapshots, protect costs, and require the current offer for approval", async () => {
  const db = await createDatabase();
  try {
    const service = new Service(db);
    const customer: Identity = { owner: "thesis-customer", role: "guest" };
    const other: Identity = { owner: "other-customer", role: "guest" };
    const admin: Identity = { owner: "thesis-admin", role: "admin" };
    const call = (
      method: string,
      path: string,
      body: any = {},
      identity = customer,
    ) => service.handle(method, path, body, new URLSearchParams(), identity);
    let order = await call("POST", "custom-orders", {
      customer: "Pelanggan uji",
      specification: emptySpecification,
    });
    assert.equal(order.actualCost, null);
    await assert.rejects(call("GET", "admin/custom-orders"), /pengelola/);
    await assert.rejects(
      call("GET", `custom-orders/${order.id}`, {}, other),
      /tidak ditemukan/,
    );
    await assert.rejects(
      call("POST", `custom-orders/${order.id}/approve`, {
        version: order.version,
      }),
      /Belum ada/,
    );
    const review = {
      version: order.version,
      costs: sampleCost,
      internalNote: "CATATAN_RAHASIA_PENGELOLA",
      publicNote: "Penawaran contoh setelah pemeriksaan",
      publish: false,
      terms: { included: "Bahan dan pengerjaan", excluded: "Pengiriman belum termasuk", estimatedTime: "Dua minggu setelah persetujuan", timeBasis: "Kapasitas contoh pengujian" },
    };
    let internal = await call(
      "POST",
      `admin/custom-orders/${order.id}/review`,
      review,
      admin,
    );
    assert.equal(internal.status, "reviewed");
    internal = await call(
      "POST",
      `admin/custom-orders/${order.id}/review`,
      { ...review, version: internal.version, publish: true },
      admin,
    );
    assert.equal(internal.revisions[0].reviews.length, 2);
    order = await call("GET", `custom-orders/${order.id}`);
    assert.equal(order.revisions[0].offer.amount, 4375000);
    const customerPayload = JSON.stringify(await call("GET", "custom-orders"));
    for (const secret of [
      "CATATAN_RAHASIA",
      "unitPrice",
      "hourlyRate",
      "internalNote",
      "calculation",
      "reviews",
      "costs",
    ])
      assert.ok(!customerPayload.includes(secret), secret);
    const staleVersion = order.version;
    order = await call("POST", `custom-orders/${order.id}/revise`, {
      version: order.version,
      specification: { ...emptySpecification, widthCm: 180 },
      reason: "Lebar ditambah",
    });
    assert.equal(order.status, "submitted");
    assert.equal(order.revisions[0].specification.widthCm, 160);
    assert.equal(order.revisions[1].specification.widthCm, 180);
    assert.equal(order.revisions[1].offer, null);
    await assert.rejects(
      call("POST", `custom-orders/${order.id}/approve`, {
        version: staleVersion,
      }),
      /berubah/,
    );
    await assert.rejects(
      call("POST", `custom-orders/${order.id}/approve`, {
        version: order.version,
      }),
      /Belum ada/,
    );
    await call("POST", `admin/custom-orders/${order.id}/start-review`, { version: order.version }, admin);
    order = await call("GET", `custom-orders/${order.id}`);
    internal = await call(
      "POST",
      `admin/custom-orders/${order.id}/review`,
      { ...review, version: order.version, publish: true },
      admin,
    );
    order = await call("POST", `custom-orders/${order.id}/approve`, {
      version: internal.version,
    });
    assert.equal(order.status, "approved");
    assert.equal(order.revisions[1].decision.revision, 2);
    await assert.rejects(
      call(
        "POST",
        `admin/custom-orders/${order.id}/review`,
        { ...review, version: order.version },
        admin,
      ),
      /tidak dapat/,
    );
    const reload = new Service(db);
    const saved = await reload.handle(
      "GET",
      `custom-orders/${order.id}`,
      {},
      new URLSearchParams(),
      customer,
    );
    assert.equal(saved.status, "approved");
    assert.equal(saved.revisions.length, 2);
    const changed = await call("POST", `custom-orders/${order.id}/revise`, { version: saved.version, specification: emptySpecification, reason: "Usulan setelah persetujuan" });
    assert.equal(changed.acceptedRevision, 2);
    assert.equal(changed.revisions.length, 3);
    assert.deepEqual(changed.revisions[1].decision, saved.revisions[1].decision);
  } finally {
    await db.close();
  }
});
