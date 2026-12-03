import { z } from "zod";
import {
  randomBytes,
  createHash,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { ApiError, type Service, type Identity } from "./service";
import { resolveAttachments, uploadAttachment } from "./attachments";
import { acceptedRevision } from "./custom-orders";
const short = z.string().trim().max(2000);
const amount = z.number().int().min(0).max(1000000000);
const digest = (v: string) => createHash("sha256").update(v).digest("hex");
export const businessDefaults = {
  bank: "",
  accountNumber: "",
  accountName: "",
  depositPercent: 0,
  deliveryAreas: "",
  deliveryTerms: "",
  installationTerms: "",
  hours: "",
  mapsUrl: "",
  changesPolicy: "",
  damagePolicy: "",
  workshopPhoto: "",
};
const settingsSchema = z.object({
  bank: short,
  accountNumber: short,
  accountName: short,
  depositPercent: z.number().int().min(1).max(100),
  deliveryAreas: short,
  deliveryTerms: short,
  installationTerms: short,
  hours: short,
  mapsUrl: z
    .string()
    .max(500)
    .refine(
      (v) =>
        !v ||
        /^https:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.app\.goo\.gl\/)/.test(
          v,
        ),
    ),
  changesPolicy: short,
  damagePolicy: short,
  workshopPhoto: z
    .string()
    .max(100)
    .refine((v) => !v || /^\/v1\/commerce\/media\/[a-f0-9-]+$/.test(v)),
});
export async function commerce(
  s: Service,
  method: string,
  path: string,
  b: any,
  i: Identity,
) {
  const admin = path.startsWith("admin/");
  if (admin && i.role !== "admin")
    throw new ApiError(403, "Akses pengelola diperlukan.");
  const p = path
    .replace(/^admin\//, "")
    .split("/")
    .slice(1);
  const settings = async () =>
    (await s.list("businessSettings"))[0] || businessDefaults;
  if (p[0] === "settings") {
    if (method === "GET") return settings();
    if (admin && method === "POST") {
      const input = settingsSchema.parse(b);
      const old = (await s.list("businessSettings"))[0];
      return old
        ? s.update("businessSettings", old.id, input)
        : s.put("businessSettings", input);
    }
  }
  if (admin && p[0] === "media" && method === "POST") {
    if (!String(b.mime).startsWith("image/"))
      throw new ApiError(400, "Unggah foto JPG, PNG, atau WEBP.");
    const file = await uploadAttachment(s, b, i.owner);
    await s.put("publicMedia", { fileId: file.id }, i.owner, file.id);
    return { url: `/v1/commerce/media/${file.id}` };
  }
  if (!admin && p[0] === "media" && p[1] && method === "GET") {
    await s.get("publicMedia", p[1]);
    const f = await s.get("customAttachment", p[1]);
    return { media: true, mime: f.mime, base64: f.base64 };
  }
  if (admin && p[0] === "products") {
    if (method === "GET") return s.list("product");
    if (method === "POST" && p[1]) {
      const input = z
        .object({
          saleMode: z.enum(["custom", "ready"]),
          stock: z.number().int().min(0).max(10000),
          confirmedPrice: amount,
          realPhoto: z
            .string()
            .max(100)
            .refine((v) => !v || /^\/v1\/commerce\/media\/[a-f0-9-]+$/.test(v)),
          description: short,
          materialInfo: short,
          leadTime: short,
          verified: z.boolean(),
        })
        .parse(b);
      if (
        input.verified &&
        (!input.realPhoto || !input.confirmedPrice || !input.materialInfo)
      )
        throw new ApiError(
          400,
          "Foto asli, harga, dan bahan wajib diisi untuk produk terverifikasi.",
        );
      const product = await s.get("product", p[1]);
      return s.update("product", p[1], { ...product, ...input });
    }
  }
  if (p[0] === "profile") {
    const users = await s.db.query<any>(
      "SELECT id,name,email FROM customer_accounts WHERE id=$1",
      [i.owner],
    );
    if (!users.rows.length)
      throw new ApiError(401, "Masuk ke akun terlebih dahulu.");
    if (method === "GET")
      return {
        ...users.rows[0],
        addresses: (await s.list("addressBook", i.owner))[0]?.addresses || [],
      };
    if (method === "POST") {
      const input = z
        .object({
          name: z.string().trim().min(2).max(100),
          addresses: z
            .array(
              z.object({
                label: z.string().trim().min(1).max(50),
                name: z.string().trim().min(2).max(100),
                phone: z.string().trim().min(8).max(25),
                address: z.string().trim().min(5).max(500),
                city: z.string().trim().min(2).max(100),
                postcode: z.string().trim().max(10),
              }),
            )
            .max(5),
        })
        .parse(b);
      await s.db.query("UPDATE customer_accounts SET name=$1 WHERE id=$2", [
        input.name,
        i.owner,
      ]);
      const profile = (await s.list("profile", i.owner))[0];
      if (profile)
        await s.update(
          "profile",
          profile.id,
          { name: input.name, email: users.rows[0].email },
          i.owner,
        );
      const old = (await s.list("addressBook", i.owner))[0];
      if (old)
        await s.update(
          "addressBook",
          old.id,
          { addresses: input.addresses },
          i.owner,
        );
      else await s.put("addressBook", { addresses: input.addresses }, i.owner);
      return { ok: true };
    }
  }
  if (p[0] === "security" && method === "POST") {
    const input = z
      .object({
        password: z.string().min(8).max(128),
        newPassword: z.string().min(8).max(128).optional(),
      })
      .parse(b);
    const rows = await s.db.query<any>(
      "SELECT salt,password FROM customer_accounts WHERE id=$1",
      [i.owner],
    );
    const u = rows.rows[0];
    if (
      !u ||
      !timingSafeEqual(
        scryptSync(input.password, u.salt, 64),
        Buffer.from(u.password, "hex"),
      )
    )
      throw new ApiError(403, "Kata sandi saat ini tidak cocok.");
    if (input.newPassword) {
      const salt = randomBytes(16).toString("hex");
      await s.db.query(
        "UPDATE customer_accounts SET salt=$1,password=$2 WHERE id=$3",
        [
          salt,
          scryptSync(input.newPassword, salt, 64).toString("hex"),
          i.owner,
        ],
      );
      await s.db.query("DELETE FROM sessions WHERE owner=$1", [i.owner]);
      return { ok: true };
    }
    const code = randomBytes(24).toString("hex");
    await s.db.query("UPDATE customer_accounts SET recovery=$1 WHERE id=$2", [
      digest(code),
      i.owner,
    ]);
    return { code };
  }
  if (p[0] === "recover" && method === "POST") {
    const input = z
      .object({
        email: z.string().trim().toLowerCase().pipe(z.email()),
        code: z.string().length(48),
        password: z.string().min(8).max(128),
      })
      .parse(b);
    const r = await s.db.query<any>(
      "SELECT id,recovery FROM customer_accounts WHERE email=$1",
      [input.email],
    );
    const u = r.rows[0];
    if (
      !u?.recovery ||
      !timingSafeEqual(
        Buffer.from(u.recovery, "hex"),
        Buffer.from(digest(input.code), "hex"),
      )
    )
      throw new ApiError(400, "Email atau kode pemulihan tidak cocok.");
    const salt = randomBytes(16).toString("hex");
    await s.db.query(
      "UPDATE customer_accounts SET salt=$1,password=$2,recovery=NULL WHERE id=$3",
      [salt, scryptSync(input.password, salt, 64).toString("hex"), u.id],
    );
    await s.db.query("DELETE FROM sessions WHERE owner=$1", [u.id]);
    return { ok: true };
  }
  if (p[0] === "orders" && !p[1] && admin && method === "GET") {
    const normal = await s.list("order"),
      custom = await s.list("customOrder");
    return [
      ...normal.map((o) => ({
        id: o.id,
        kind: "order",
        name: o.contact?.name,
        status: o.status,
        createdAt: o.createdAt,
      })),
      ...custom.map((o) => ({
        id: o.id,
        kind: "customOrder",
        name: o.customer,
        status: o.status,
        createdAt: o.createdAt,
      })),
    ].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }
  if (p[0] !== "orders" || !p[2])
    throw new ApiError(404, "Endpoint tidak ditemukan.");
  const kind = z.enum(["order", "customOrder"]).parse(p[1]);
  const order = await s.get(kind, p[2], admin ? undefined : i.owner);
  const key = kind + ":" + order.id;
  const states = await s.db.query<any>(
    "SELECT data,version FROM records WHERE kind='fulfillment' AND id=$1",
    [key],
  );
  const state = states.rows[0]?.data || {
    stage: "waiting",
    billing: null,
    delivery: null,
    payments: [],
    history: [],
  };
  const version = states.rows[0]?.version || 0;
  const base =
    kind === "customOrder"
      ? acceptedRevision(order)?.decision?.amount
      : order.total;
  if (method === "GET" && !p[3])
    return {
      ...state,
      version,
      base: base ?? null,
      eligible: kind === "order" || !!acceptedRevision(order),
    };
  if (method === "GET" && p[3] === "files" && p[4]) {
    if (
      !state.payments.some((x: any) => x.files.some((f: any) => f.id === p[4]))
    )
      throw new ApiError(404, "Bukti tidak ditemukan.");
    const f = await s.get("customAttachment", p[4]);
    return { name: f.name, mime: f.mime, base64: f.base64 };
  }
  if (method !== "POST") throw new ApiError(404, "Endpoint tidak ditemukan.");
  if (b.version !== version)
    throw new ApiError(409, "Data berubah. Muat ulang pesanan.");
  const paid = () =>
    state.payments
      .filter((x: any) => x.status === "verified")
      .reduce((n: number, x: any) => n + x.amount, 0);
  if (admin && p[3] === "billing") {
    if (base == null || (kind === "customOrder" && !acceptedRevision(order)))
      throw new ApiError(409, "Penawaran harus disetujui terlebih dahulu.");
    if (state.payments.length || state.stage !== "waiting")
      throw new ApiError(
        409,
        "Tagihan dikunci setelah bukti pembayaran dikirim.",
      );
    const input = z
      .object({
        shipping: amount,
        installation: amount,
        depositPercent: z.number().int().min(1).max(100),
        note: short,
      })
      .parse(b);
    const info = await settings();
    if (!info.bank || !info.accountNumber || !info.accountName)
      throw new ApiError(
        409,
        "Lengkapi rekening pada pengaturan usaha terlebih dahulu.",
      );
    const total = base + input.shipping + input.installation;
    state.billing = {
      ...input,
      base,
      total,
      deposit: Math.ceil((total * input.depositPercent) / 100),
      bank: info.bank,
      accountNumber: info.accountNumber,
      accountName: info.accountName,
      at: new Date().toISOString(),
    };
  } else if (!admin && p[3] === "payment") {
    if (!state.billing) throw new ApiError(409, "Tagihan belum diterbitkan.");
    if (state.payments.some((x: any) => x.status === "pending"))
      throw new ApiError(409, "Tunggu verifikasi bukti sebelumnya.");
    const input = z
      .object({
        amount: amount.refine((v) => v > 0),
        attachmentIds: z.array(z.string().uuid()).min(1).max(3),
        note: short,
      })
      .parse(b);
    if (input.amount > state.billing.total - paid())
      throw new ApiError(400, "Jumlah melebihi sisa tagihan.");
    const files = await resolveAttachments(s, input.attachmentIds, i.owner);
    state.payments.push({
      id: randomBytes(12).toString("hex"),
      amount: input.amount,
      note: input.note,
      files,
      status: "pending",
      at: new Date().toISOString(),
    });
  } else if (admin && p[3] === "verify") {
    const input = z
      .object({
        id: z.string(),
        status: z.enum(["verified", "rejected"]),
        note: z.string().trim().min(3).max(2000),
      })
      .parse(b);
    const payment = state.payments.find((x: any) => x.id === input.id);
    if (!payment || payment.status !== "pending")
      throw new ApiError(409, "Bukti sudah diproses atau tidak ditemukan.");
    Object.assign(payment, {
      status: input.status,
      reviewNote: input.note,
      reviewedAt: new Date().toISOString(),
    });
  } else if (!admin && p[3] === "delivery") {
    if (["shipped", "completed"].includes(state.stage))
      throw new ApiError(409, "Pengiriman sudah dikunci.");
    state.delivery = z
      .object({
        method: z.enum(["delivery", "pickup"]),
        name: z.string().trim().min(2).max(100),
        phone: z.string().trim().min(8).max(25),
        address: z.string().trim().min(5).max(1000),
      })
      .parse(b);
  } else if (admin && p[3] === "progress") {
    const input = z
      .object({
        stage: z.enum(["producing", "ready", "shipped", "completed"]),
        note: z.string().trim().min(3).max(2000),
        tracking: short.default(""),
      })
      .parse(b);
    const next: Record<string, string> = {
      waiting: "producing",
      producing: "ready",
      ready: "shipped",
      shipped: "completed",
    };
    if (next[state.stage] !== input.stage)
      throw new ApiError(409, "Ikuti urutan produksi sampai selesai.");
    if (!state.billing || paid() < state.billing.deposit)
      throw new ApiError(409, "DP harus diverifikasi sebelum produksi.");
    if (
      input.stage === "shipped" &&
      (paid() < state.billing.total || !state.delivery)
    )
      throw new ApiError(
        409,
        "Pelunasan dan alamat/pengambilan wajib dilengkapi.",
      );
    state.stage = input.stage;
    state.tracking = input.tracking;
  } else throw new ApiError(404, "Tindakan tidak tersedia.");
  state.history.push({
    action: p[3],
    note: String(b.note || ""),
    at: new Date().toISOString(),
    actor: admin ? "Pengelola" : "Pelanggan",
  });
  if (version) await s.update("fulfillment", key, state, undefined, version);
  else await s.put("fulfillment", state, undefined, key);
  return { ...state, version: version + 1, base, eligible: true };
}
