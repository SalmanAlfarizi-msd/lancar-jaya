import { z } from "zod";
import { randomUUID } from "node:crypto";
import {
  calculateJobCost,
  costingSchema,
  specificationSchema,
} from "../../packages/domain/job-order";
import { ApiError, type Service, type Identity } from "./service";
import {
  attachmentIdsSchema,
  resolveAttachments,
  uploadAttachment,
} from "./attachments";

const note = z.string().trim().min(3).max(2000);
const termsSchema = z.object({
  included: note,
  excluded: note,
  estimatedTime: note,
  timeBasis: note,
});
export function acceptedRevision(order: any) {
  return [...order.revisions].reverse().find((r: any) => r.decision?.status === "approved");
}

// Explicit projection: internal cost sheets and review notes never enter customer responses.
function customerView(order: any) {
  return {
    id: order.id,
    version: order.version,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    productSnapshot: order.productSnapshot || null,
    history: order.history || [],
    customer: order.customer,
    status: order.status,
    actualCost: null,
    acceptedRevision: acceptedRevision(order)?.number || null,
    revisions: order.revisions.map((r: any) => ({
      number: r.number,
      specification: r.specification,
      reason: r.reason,
      submittedAt: r.submittedAt,
      offer: r.offer ? {
        id: r.offer.id, revision: r.offer.revision, currency: r.offer.currency || "IDR",
        specification: r.offer.specification || r.specification,
        amount: r.offer.amount, note: r.offer.note, issuedAt: r.offer.issuedAt,
        simulation: r.offer.simulation, exclusions: r.offer.exclusions,
        terms: r.offer.terms || null,
      } : null,
      decision: r.decision,
      clarification: r.clarification || [],
      rejection: r.rejection || null,
      attachments: r.attachments || [],
    })),
  };
}
export async function customOrders(
  s: Service,
  method: string,
  path: string,
  body: any,
  identity: Identity,
) {
  const admin = path.startsWith("admin/custom-orders");
  if (admin && identity.role !== "admin")
    throw new ApiError(403, "Akses pengelola diperlukan.");
  const prefix = admin ? "admin/custom-orders" : "custom-orders";
  const tail = path.slice(prefix.length).split("/").filter(Boolean);
  const view = (o: any) => (admin ? o : customerView(o));
  if (
    !admin &&
    method === "POST" &&
    tail.length === 1 &&
    tail[0] === "attachments"
  )
    return uploadAttachment(s, body, identity.owner);
  if (!tail.length && method === "GET") {
    return {
      items: (
        await s.list("customOrder", admin ? undefined : identity.owner)
      ).map(view),
    };
  }
  if (!admin && !tail.length && method === "POST") {
    const parsed = z
      .object({
        customer: z.string().trim().min(2).max(100),
        specification: specificationSchema,
        attachmentIds: attachmentIdsSchema.default([]),
        productId: z.string().trim().min(1).max(100).optional(),
      })
      .parse(body);
    const product = parsed.productId ? await s.get("product", parsed.productId) : null;
    if (product && !product.active)
      throw new ApiError(409, "Produk tidak tersedia untuk permintaan baru.");
    const now = new Date().toISOString();
    const attachments = await resolveAttachments(
      s,
      parsed.attachmentIds,
      identity.owner,
    );
    const order = await s.put(
      "customOrder",
      {
        customer: parsed.customer,
        status: "submitted",
        actualCost: null,
        createdAt: now,
        updatedAt: now,
        productSnapshot: product ? {
          id: product.id, version: product.version, name: product.name,
          category: product.category, description: product.description,
          materialId: product.materialId, colorId: product.colorId,
          dimensions: { width: product.width, height: product.height, depth: product.depth, unit: "mm" },
          photo: product.realPhoto || null,
          referencePrice: product.verified && product.confirmedPrice ? product.confirmedPrice : null,
          currency: "IDR",
          capturedAt: now,
        } : null,
        history: [{ action: "submitted", actor: "Pelanggan", at: now, revision: 1 }],
        revisions: [
          {
            number: 1,
            specification: parsed.specification,
            attachments,
            reason: "Pengajuan awal",
            submittedAt: now,
            offer: null,
            decision: null,
          },
        ],
      },
      identity.owner,
    );
    return customerView(order);
  }
  if (!tail[0]) throw new ApiError(404, "Endpoint tidak ditemukan.");
  const order = await s.get(
    "customOrder",
    tail[0],
    admin ? undefined : identity.owner,
  );
  if (method === "GET" && tail.length === 1) return view(order);
  if (method === "GET" && tail.length === 3 && tail[1] === "attachments") {
    const belongs = order.revisions.some((r: any) =>
      (r.attachments || []).some((a: any) => a.id === tail[2]),
    );
    if (!belongs)
      throw new ApiError(404, "Lampiran tidak ditemukan pada pesanan ini.");
    const file = await s.get("customAttachment", tail[2]);
    return { name: file.name, mime: file.mime, base64: file.base64 };
  }
  if (method !== "POST" || tail.length !== 2)
    throw new ApiError(404, "Tindakan tidak tersedia.");
  const version = z.number().int().positive().parse(body.version);
  if (version !== order.version)
    throw new ApiError(
      409,
      "Pesanan telah berubah. Muat ulang sebelum melanjutkan.",
    );
  const latest = order.revisions.at(-1);
  const accepted = acceptedRevision(order);
  let eventNote = "";
  if (!admin && method === "POST" && tail[1] === "revise") {
    if (!["submitted", "reviewed", "offered", "approved", "declined"].includes(order.status))
      throw new ApiError(409, "Jawab klarifikasi atau tunggu pemeriksaan permintaan.");
    const parsed = z
      .object({
        specification: specificationSchema,
        reason: z.string().trim().min(3).max(2000),
        attachmentIds: attachmentIdsSchema.optional(),
      })
      .parse(body);
    const attachments =
      parsed.attachmentIds === undefined
        ? latest.attachments || []
        : await resolveAttachments(s, parsed.attachmentIds, identity.owner);
    order.revisions.push({
      number: latest.number + 1,
      ...parsed,
      attachments,
      submittedAt: new Date().toISOString(),
      offer: null,
      decision: null,
    });
    order.status = "submitted";
    eventNote = parsed.reason;
  } else if (admin && tail[1] === "start-review") {
    if (order.status !== "submitted") throw new ApiError(409, "Permintaan tidak menunggu pemeriksaan.");
    order.status = "reviewed";
  } else if (admin && tail[1] === "clarify") {
    if (order.status !== "reviewed") throw new ApiError(409, "Mulai pemeriksaan sebelum meminta klarifikasi.");
    eventNote = note.parse(body.question);
    latest.clarification = [...(latest.clarification || []), { question: eventNote, askedAt: new Date().toISOString(), answer: null }];
    order.status = "clarification";
  } else if (!admin && tail[1] === "answer") {
    if (order.status !== "clarification") throw new ApiError(409, "Tidak ada klarifikasi aktif.");
    eventNote = note.parse(body.answer);
    const question = latest.clarification?.at(-1);
    if (!question || question.answer) throw new ApiError(409, "Klarifikasi sudah dijawab.");
    question.answer = eventNote;
    question.answeredAt = new Date().toISOString();
    order.status = "reviewed";
  } else if (admin && tail[1] === "reject") {
    if (order.status !== "reviewed") throw new ApiError(409, "Penolakan hanya saat pemeriksaan.");
    eventNote = note.parse(body.reason);
    latest.rejection = { reason: eventNote, at: new Date().toISOString() };
    order.status = "rejected";
  } else if (!admin && tail[1] === "decline") {
    if (order.status !== "offered" || !latest.offer) throw new ApiError(409, "Tidak ada penawaran aktif.");
    eventNote = note.parse(body.reason);
    latest.decision = { status: "declined", revision: latest.number, at: new Date().toISOString(), reason: eventNote };
    order.status = "declined";
  } else if (admin && tail[1] === "offer") {
    if (order.status !== "reviewed") throw new ApiError(409, "Penawaran hanya dapat dibuat setelah pemeriksaan.");
    const input = z.object({ amount: z.number().int().nonnegative().max(1_000_000_000), publicNote: note, terms: termsSchema }).parse(body);
    latest.offer = {
      id: randomUUID(), revision: latest.number, currency: "IDR",
      specification: structuredClone(latest.specification), issuedBy: identity.owner,
      amount: input.amount, note: input.publicNote, terms: input.terms,
      exclusions: input.terms.excluded, issuedAt: new Date().toISOString(), simulation: true,
    };
    order.status = "offered";
  } else if (admin && method === "POST" && tail[1] === "review") {
    if (!["submitted", "reviewed"].includes(order.status))
      throw new ApiError(
        409,
        "Versi ini tidak dapat diperiksa ulang. Tunggu revisi pelanggan.",
      );
    const parsed = z
      .object({
        costs: costingSchema,
        internalNote: z.string().trim().min(3).max(2000),
        publicNote: z.string().trim().min(3).max(2000),
        publish: z.boolean(),
        terms: termsSchema.optional(),
      })
      .parse(body);
    const calculation = calculateJobCost(parsed.costs);
    if (parsed.publish && !parsed.terms)
      throw new ApiError(400, "Lengkapi cakupan dan perkiraan waktu penawaran beserta dasarnya.");
    if (parsed.publish && order.status !== "reviewed")
      throw new ApiError(409, "Mulai pemeriksaan sebelum mengirim penawaran.");
    latest.costs = parsed.costs;
    latest.calculation = calculation;
    latest.internalNote = parsed.internalNote;
    latest.reviews = [
      ...(latest.reviews || []),
      {
        costs: parsed.costs,
        calculation,
        internalNote: parsed.internalNote,
        publicNote: parsed.publicNote,
        at: new Date().toISOString(),
        reviewer: identity.owner,
      },
    ];
    if (parsed.publish)
      latest.offer = {
        id: randomUUID(),
        revision: latest.number,
        currency: "IDR",
        specification: structuredClone(latest.specification),
        issuedBy: identity.owner,
        amount: calculation.offer,
        note: parsed.publicNote,
        issuedAt: new Date().toISOString(),
        simulation: true,
        terms: parsed.terms,
        exclusions:
          parsed.terms?.excluded || "Belum ditentukan",
      };
    order.status = parsed.publish ? "offered" : "reviewed";
  } else if (!admin && method === "POST" && tail[1] === "approve") {
    if (order.status !== "offered" || !latest.offer)
      throw new ApiError(409, "Belum ada penawaran aktif untuk disetujui.");
    if (accepted) {
      const state = await s.db.query<any>("SELECT data FROM records WHERE kind='fulfillment' AND id=$1", [`customOrder:${order.id}`]);
      if (state.rows[0]?.data.billing && latest.offer.amount !== accepted.decision.amount)
        throw new ApiError(409, "Perubahan harga setelah tagihan terbit memerlukan kesepakatan penyesuaian pembayaran dengan pengelola. Kesepakatan sebelumnya tetap berlaku.");
    }
    latest.decision = {
      status: "approved",
      at: new Date().toISOString(),
      revision: latest.number,
      amount: latest.offer.amount,
    };
    order.status = "approved";
  } else throw new ApiError(404, "Endpoint tidak ditemukan.");
  order.updatedAt = new Date().toISOString();
  order.history = [...(order.history || []), {
    action: tail[1] === "review" ? (body.publish ? "offered" : "reviewed") : tail[1],
    actor: admin ? "Pengelola" : "Pelanggan",
    at: order.updatedAt,
    revision: order.revisions.at(-1).number,
    ...(eventNote ? { note: eventNote } : {}),
  }];
  return view(
    await s.update(
      "customOrder",
      order.id,
      order,
      admin ? undefined : identity.owner,
      version,
    ),
  );
}
