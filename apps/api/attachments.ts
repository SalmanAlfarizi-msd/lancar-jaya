import { z } from "zod";
import { ApiError, type Service } from "./service";
import {
  attachmentMaxBytes,
  attachmentMaxCount,
  attachmentTotalBytes,
  type Attachment,
} from "../../packages/domain/attachments";

export const attachmentIdsSchema = z
  .array(z.string().uuid())
  .max(attachmentMaxCount)
  .refine(
    (ids) => new Set(ids).size === ids.length,
    "Lampiran tidak boleh duplikat.",
  );
export async function uploadAttachment(
  s: Service,
  body: unknown,
  owner: string,
) {
  const input = z
    .object({
      name: z
        .string()
        .trim()
        .min(1)
        .max(160)
        .regex(/^[^\\/\x00-\x1f]+$/),
      mime: z.enum([
        "image/jpeg",
        "image/png",
        "image/webp",
        "application/pdf",
      ]),
      description: z.string().trim().max(500).default(""),
      base64: z
        .string()
        .min(4)
        .max(Math.ceil(attachmentMaxBytes / 3) * 4)
        .regex(
          /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/,
        ),
    })
    .parse(body);
  const bytes = Buffer.from(input.base64, "base64");
  const valid =
    input.mime === "image/jpeg"
      ? bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) &&
        /\.jpe?g$/i.test(input.name)
      : input.mime === "image/png"
        ? bytes
            .subarray(0, 8)
            .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
          /\.png$/i.test(input.name)
        : input.mime === "image/webp"
          ? bytes.toString("ascii", 0, 4) === "RIFF" &&
            bytes.toString("ascii", 8, 12) === "WEBP" &&
            /\.webp$/i.test(input.name)
          : bytes.toString("ascii", 0, 5) === "%PDF-" &&
            /\.pdf$/i.test(input.name);
  if (!valid || !bytes.length || bytes.length > attachmentMaxBytes)
    throw new ApiError(
      400,
      "File harus JPG, PNG, WEBP, atau PDF yang valid, maksimal 5 MB.",
    );
  const { rows } = await s.db.query<{ count: number }>(
    "SELECT COUNT(*)::int AS count FROM records WHERE kind='customAttachment' AND owner=$1",
    [owner],
  );
  if (rows[0].count >= 50)
    throw new ApiError(400, "Batas 50 unggahan untuk sesi ini tercapai.");
  const stored = await s.put(
    "customAttachment",
    { ...input, size: bytes.length },
    owner,
  );
  return metadata(stored);
}
export function metadata(record: any): Attachment {
  return {
    id: record.id,
    name: record.name,
    mime: record.mime,
    size: record.size,
    description: record.description || "",
  };
}
export async function resolveAttachments(
  s: Service,
  ids: string[],
  owner: string,
) {
  const records: Attachment[] = [];
  for (const id of ids)
    records.push(metadata(await s.get("customAttachment", id, owner)));
  if (records.reduce((sum, r) => sum + r.size, 0) > attachmentTotalBytes)
    throw new ApiError(400, "Total lampiran maksimal 15 MB per versi pesanan.");
  return records;
}
