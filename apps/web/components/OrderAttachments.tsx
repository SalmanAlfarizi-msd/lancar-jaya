"use client";
import { useState } from "react";
import { api } from "./store-api";
import {
  attachmentAccept,
  attachmentMaxBytes,
  attachmentMaxCount,
  attachmentTotalBytes,
  type Attachment,
} from "../../../packages/domain/attachments";
type DraftAttachment = Attachment & { preview?: string };
const size = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;
export function AttachmentPicker({
  value,
  onChange,
  onBusy,
}: {
  value: DraftAttachment[];
  onChange: (items: DraftAttachment[]) => void;
  onBusy: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [description, setDescription] = useState("");
  return (
    <fieldset className="order-attachments">
      <legend>Foto & dokumen referensi (opsional)</legend>
      <p>
        Tambahkan contoh model, foto ruang, atau sketsa ukuran agar pengelola
        lebih mudah memahami kebutuhan Anda.
      </p>
      <p className="custom-muted">
        JPG, PNG, WEBP, PDF · Maksimal 5 file, 5 MB per file, total 15 MB.
        Lampiran dapat dilihat oleh Anda dan pengelola pesanan.
      </p>
      <label className="field">
        Keterangan untuk file yang akan ditambahkan
        <input
          maxLength={500}
          value={description}
          disabled={busy}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Contoh: model pintu pilihan, ukuran pada halaman 2"
        />
      </label>
      <label className="field">
        Pilih foto atau file
        <input
          type="file"
          accept={attachmentAccept}
          multiple
          disabled={busy || value.length >= attachmentMaxCount}
          onChange={async (event) => {
            const files = Array.from(event.currentTarget.files || []);
            event.currentTarget.value = "";
            setMessage("");
            if (!files.length) return;
            if (files.length + value.length > attachmentMaxCount) {
              setMessage(
                "Maksimal 5 lampiran. Hapus salah satu sebelum menambah file.",
              );
              return;
            }
            if (
              files.some(
                (f) =>
                  !f.size ||
                  f.size > attachmentMaxBytes ||
                  !/\.(jpe?g|png|webp|pdf)$/i.test(f.name),
              )
            ) {
              setMessage(
                "Pilih JPG, PNG, WEBP, atau PDF berukuran maksimal 5 MB per file; file kosong tidak diterima.",
              );
              return;
            }
            if (
              files.reduce((s, f) => s + f.size, 0) +
                value.reduce((s, f) => s + f.size, 0) >
              attachmentTotalBytes
            ) {
              setMessage("Total lampiran maksimal 15 MB.");
              return;
            }
            setBusy(true);
            onBusy(true);
            const added = [...value];
            try {
              for (const file of files) {
                setMessage(`Mengunggah ${file.name}…`);
                const data = await new Promise<string>((resolve, reject) => {
                  const reader = new FileReader();
                  reader.onload = () => resolve(String(reader.result));
                  reader.onerror = () =>
                    reject(new Error("File tidak dapat dibaca."));
                  reader.readAsDataURL(file);
                });
                const ext = file.name.split(".").at(-1)!.toLowerCase();
                const mime = (
                  {
                    jpg: "image/jpeg",
                    jpeg: "image/jpeg",
                    png: "image/png",
                    webp: "image/webp",
                    pdf: "application/pdf",
                  } as Record<string, string>
                )[ext];
                const result = await api("custom-orders/attachments", "POST", {
                  name: file.name,
                  mime,
                  description,
                  base64: data.split(",")[1],
                });
                added.push({
                  ...result,
                  preview: mime.startsWith("image/")
                    ? `data:${mime};base64,${data.split(",")[1]}`
                    : undefined,
                });
                onChange([...added]);
              }
              setMessage(
                "Lampiran siap. Kirim formulir untuk menyertakannya pada pesanan.",
              );
            } catch (e) {
              setMessage((e as Error).message);
            } finally {
              setBusy(false);
              onBusy(false);
            }
          }}
        />
      </label>
      <p role="status" className="custom-muted">
        {message}
      </p>
      <div className="order-file-list">
        {value.map((f) => (
          <div className="order-file" key={f.id}>
            {f.preview && <img src={f.preview} alt={`Pratinjau ${f.name}`} />}
            <div>
              <strong>{f.name}</strong>
              <small>
                {size(f.size)} · {f.mime === "application/pdf" ? "PDF" : "Foto"}
              </small>
              {f.description && <p>{f.description}</p>}
            </div>
            <button
              type="button"
              className="button outline"
              disabled={busy}
              aria-label={`Hapus ${f.name}`}
              onClick={() => onChange(value.filter((a) => a.id !== f.id))}
            >
              Hapus
            </button>
          </div>
        ))}
      </div>
    </fieldset>
  );
}
export function AttachmentList({
  files = [],
  orderId,
  admin,
}: {
  files?: Attachment[];
  orderId: string;
  admin: boolean;
}) {
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<{ src: string; name: string } | null>(
    null,
  );
  async function open(file: Attachment, image: boolean) {
    setBusy(file.id);
    setMessage("");
    try {
      const result = await api(
        `${admin ? "admin/" : ""}custom-orders/${orderId}/attachments/${file.id}`,
      );
      if (image)
        setPreview({
          src: `data:${result.mime};base64,${result.base64}`,
          name: result.name,
        });
      else {
        const bytes = Uint8Array.from(atob(result.base64), (char) =>
          char.charCodeAt(0),
        );
        const url = URL.createObjectURL(
          new Blob([bytes], { type: result.mime }),
        );
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = result.name;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      }
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy("");
    }
  }
  if (!files.length) return null;
  return (
    <section className="order-attachments" aria-label="Lampiran pesanan">
      <h3>Foto & dokumen referensi</h3>
      <div className="order-file-list">
        {files.map((file) => (
          <div key={file.id} className="order-file">
            <div>
              <strong>{file.name}</strong>
              <small>
                {size(file.size)} ·{" "}
                {file.mime === "application/pdf" ? "PDF" : "Foto"}
              </small>
              {file.description && <p>{file.description}</p>}
            </div>
            <div className="inline-actions">
              {file.mime.startsWith("image/") && (
                <button
                  className="button outline"
                  type="button"
                  disabled={!!busy}
                  onClick={() => open(file, true)}
                >
                  Lihat foto
                </button>
              )}
              <button
                className="button outline"
                type="button"
                disabled={!!busy}
                onClick={() => open(file, false)}
              >
                Unduh file
              </button>
            </div>
          </div>
        ))}
      </div>
      {busy && <p role="status">Memuat lampiran…</p>}
      {message && <p role="alert">{message}</p>}
      {preview && (
        <div className="order-file-preview">
          <button
            type="button"
            className="button outline"
            onClick={() => setPreview(null)}
          >
            Tutup pratinjau
          </button>
          <img src={preview.src} alt={preview.name} />
        </div>
      )}
    </section>
  );
}
