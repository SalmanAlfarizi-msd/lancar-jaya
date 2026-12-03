import { test } from "node:test";
import assert from "node:assert/strict";
import { createDatabase } from "../apps/api/db";
import { Service, type Identity } from "../apps/api/service";
import { emptySpecification } from "../packages/domain/job-order";
import { attachmentMaxBytes } from "../packages/domain/attachments";

test("attachments enforce formats, ownership, revision history and restricted downloads", async () => {
  const db = await createDatabase();
  try {
    const s = new Service(db);
    const customer: Identity = { owner: "files-owner", role: "guest" };
    const stranger: Identity = { owner: "files-stranger", role: "guest" };
    const admin: Identity = { owner: "files-admin", role: "admin" };
    const call = (
      method: string,
      path: string,
      body: any = {},
      identity = customer,
    ) => s.handle(method, path, body, new URLSearchParams(), identity);
    const input = {
      name: "ukuran.pdf",
      mime: "application/pdf",
      base64: Buffer.from("%PDF-1.4\n%test fixture\n%%EOF").toString("base64"),
      description: "Ukuran lemari",
    };
    const file = await call("POST", "custom-orders/attachments", input);
    assert.ok(file.id);
    assert.equal(file.base64, undefined);
    await assert.rejects(
      call("POST", "custom-orders/attachments", {
        ...input,
        name: "../ukuran.pdf",
      }),
    );
    await assert.rejects(
      call("POST", "custom-orders/attachments", {
        ...input,
        base64: Buffer.from("<html>bad</html>").toString("base64"),
      }),
    );
    await assert.rejects(
      call("POST", "custom-orders/attachments", {
        ...input,
        mime: "image/png",
      }),
    );
    await assert.rejects(
      call("POST", "custom-orders/attachments", {
        ...input,
        base64: Buffer.alloc(attachmentMaxBytes + 1).toString("base64"),
      }),
    );
    const body = {
      customer: "Pengguna contoh",
      specification: emptySpecification,
      attachmentIds: [file.id],
    };
    await assert.rejects(
      call("POST", "custom-orders", body, stranger),
      /tidak ditemukan/,
    );
    await assert.rejects(
      call("POST", "custom-orders", {
        ...body,
        attachmentIds: [file.id, file.id],
      }),
    );
    let order = await call("POST", "custom-orders", body);
    assert.equal(order.revisions[0].attachments[0].name, "ukuran.pdf");
    assert.ok(!JSON.stringify(order).includes("base64"));
    const endpoint = `custom-orders/${order.id}/attachments/${file.id}`;
    assert.equal((await call("GET", endpoint)).base64, input.base64);
    assert.equal(
      (await call("GET", "admin/" + endpoint, {}, admin)).base64,
      input.base64,
    );
    await assert.rejects(
      call("GET", endpoint, {}, stranger),
      /tidak ditemukan/,
    );
    await assert.rejects(call("GET", "admin/" + endpoint), /pengelola/);
    const orphan = await call("POST", "custom-orders/attachments", {
      ...input,
      name: "unused.pdf",
    });
    await assert.rejects(
      call("GET", `custom-orders/${order.id}/attachments/${orphan.id}`),
      /tidak ditemukan/,
    );
    order = await call("POST", `custom-orders/${order.id}/revise`, {
      version: order.version,
      specification: emptySpecification,
      reason: "Hapus referensi dari versi baru",
      attachmentIds: [],
    });
    assert.equal(order.revisions[1].attachments.length, 0);
    assert.equal(order.revisions[0].attachments.length, 1);
    assert.equal((await call("GET", endpoint)).base64, input.base64);
  } finally {
    await db.close();
  }
});
