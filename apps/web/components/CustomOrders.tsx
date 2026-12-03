"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "./store-api";
import { Fulfillment } from "./Commerce";
import { AttachmentPicker, AttachmentList } from "./OrderAttachments";
import type { Attachment } from "../../../packages/domain/attachments";
import { useSearchParams } from "next/navigation";
import { money } from "../../../packages/domain";
import {
  calculateJobCost,
  emptySpecification,
  sampleCost,
  type Specification,
  type CostInput,
} from "../../../packages/domain/job-order";

const statusLabel: Record<string, string> = {
  submitted: "Menunggu pemeriksaan",
  reviewed: "Sedang disusun pengelola",
  offered: "Penawaran tersedia",
  approved: "Disetujui pelanggan",
  clarification: "Perlu klarifikasi",
  rejected: "Permintaan ditolak",
  declined: "Penawaran ditolak pelanggan",
};
// Keep the same key for retries of the same operation, including a lost response.
// Different form data gets a new key; no personal data is stored in browser storage.
function useCustomMutation() {
  const attempts = useRef(new Map<string, string>());
  return (path: string, body: unknown) => {
    const signature = JSON.stringify([path, body]);
    let key = attempts.current.get(signature);
    if (!key) { key = crypto.randomUUID(); attempts.current.set(signature, key); }
    return api(path, "POST", body, key);
  };
}
export function SpecFields({
  value,
  onChange,
}: {
  value: Specification;
  onChange: (v: Specification) => void;
}) {
  const labels: Record<keyof Specification, string> = {
    model: "Model furnitur",
    widthCm: "Lebar (cm)",
    heightCm: "Tinggi (cm)",
    depthCm: "Kedalaman (cm)",
    material: "Bahan yang diinginkan",
    color: "Warna",
    finishing: "Finishing",
    accessories: "Aksesori",
    notes: "Catatan kebutuhan",
  };
  return (
    <div className="custom-fields">
      {Object.entries(labels).map(([key, label]) => {
        const k = key as keyof Specification;
        const numeric = ["widthCm", "heightCm", "depthCm"].includes(k);
        return (
          <label className="field" key={key}>
            {label}
            <input
              required={key === "model"}
              placeholder={numeric ? "Belum diketahui (boleh kosong)" : undefined}
              type={numeric ? "number" : "text"}
              min={numeric ? 1 : undefined}
              max={
                key === "widthCm"
                  ? 500
                  : key === "heightCm"
                    ? 400
                    : key === "depthCm"
                      ? 150
                      : undefined
              }
              step={numeric ? "0.1" : undefined}
              maxLength={2000}
              value={value[k] ?? ""}
              onChange={(e) =>
                onChange({
                  ...value,
                  [key]: numeric ? (e.target.value === "" ? null : Number(e.target.value)) : e.target.value,
                })
              }
            />
          </label>
        );
      })}
    </div>
  );
}
export function CustomRequest() {
  const mutate = useCustomMutation();
  const params = useSearchParams();
  const [spec, setSpec] = useState(() => {
    const dimension = (key: string, fallback: number | null, max: number) => {
      const value = Number(params.get(key));
      return Number.isFinite(value) && value > 0 && value <= max
        ? value
        : fallback;
    };
    return {
      ...emptySpecification,
      model: params.get("model")?.slice(0, 200) || emptySpecification.model,
      widthCm: dimension("width", null, 500),
      heightCm: dimension("height", null, 400),
      depthCm: dimension("depth", null, 150),
      color: params.get("color")?.slice(0, 200) || emptySpecification.color,
      material:
        params.get("material")?.slice(0, 200) || emptySpecification.material,
    };
  });
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [customer, setCustomer] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (uploading) return;
    setBusy(true);
    setMessage("");
    try {
      await mutate("custom-orders", {
        customer,
        ...(params.get("productId") ? { productId: params.get("productId") } : {}),
        specification: spec,
        attachmentIds: attachments.map((f) => f.id),
      });
      setSaved(true);
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="section custom-page">
      <span className="eyebrow">01 / CERITAKAN KEBUTUHAN ANDA</span>
      <h1>
        Lemari yang Anda
        <br />
        bayangkan.
      </h1>
      <p className="custom-lead">
        Kirim ukuran dan detail pilihan Anda. Pengelola akan memeriksa
        spesifikasi sebelum menyusun penawaran. Ukuran yang belum diketahui boleh dikosongkan.
      </p>
      <div className="custom-split">
        <aside>
          <h2>Mulai dari ruang Anda.</h2>
          <p>
            Pilihan bahan, model, dan batas ukuran pada prototipe ini masih
            berupa usulan. Ketersediaan dan kelayakannya perlu dikonfirmasi
            pengelola.
          </p>
          <ol className="custom-steps">
            <li>Ajukan spesifikasi lemari</li>
            <li>Pengelola memeriksa & menyusun penawaran</li>
            <li>Tinjau, revisi, atau setujui</li>
          </ol>
          <p className="custom-muted">
            Prototipe penelitian · Gunakan nama contoh saat demonstrasi. Tidak
            ada pembayaran atau produksi otomatis. Permintaan tersimpan pada
            sesi browser ini.
          </p>
        </aside>
        {saved ? (
          <div className="custom-panel" role="status">
            <h2>Permintaan tersimpan.</h2>
            <p>
              Anda dapat memantau pemeriksaan dan melihat penawaran melalui
              Pesanan saya.
            </p>
            <a className="button dark" href="/pesanan-custom">
              Lihat permintaan
            </a>
          </div>
        ) : (
          <form className="custom-panel" onSubmit={submit}>
            <label className="field">
              Nama pelanggan / nama contoh
              <input
                required
                minLength={2}
                maxLength={100}
                autoComplete="name"
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
              />
            </label>
            <SpecFields value={spec} onChange={setSpec} />
            <AttachmentPicker
              value={attachments}
              onChange={setAttachments}
              onBusy={setUploading}
            />
            <p className="custom-muted">
              Harga ditawarkan setelah pemeriksaan. Pengajuan ini belum
              merupakan persetujuan produksi.
            </p>
            {message && <p role="alert">{message}</p>}
            <button className="button dark" disabled={busy || uploading}>
              {busy ? "Menyimpan…" : "Kirim permintaan lemari"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
function SpecSummary({ spec }: { spec: Specification }) {
  return (
    <dl className="custom-summary">
      <div>
        <dt>Model</dt>
        <dd>{spec.model}</dd>
      </div>
      <div>
        <dt>Ukuran (L × T × D)</dt>
        <dd>
          {spec.widthCm ?? "Belum diketahui"} × {spec.heightCm ?? "Belum diketahui"} × {spec.depthCm ?? "Belum diketahui"} cm
        </dd>
      </div>
      <div>
        <dt>Bahan / warna</dt>
        <dd>
          {spec.material || "Belum diketahui"} / {spec.color || "Belum diketahui"}
        </dd>
      </div>
      <div>
        <dt>Finishing / aksesori</dt>
        <dd>
          {spec.finishing || "Belum diketahui"} / {spec.accessories || "Belum diketahui"}
        </dd>
      </div>
      {spec.notes && (
        <div>
          <dt>Catatan</dt>
          <dd>{spec.notes}</dd>
        </div>
      )}
    </dl>
  );
}
function Revise({
  order,
  done,
  fail,
}: {
  order: any;
  done: () => Promise<void>;
  fail: (s: string) => void;
}) {
  const mutate = useCustomMutation();
  const [spec, setSpec] = useState<Specification>(
    order.revisions.at(-1).specification,
  );
  const [attachments, setAttachments] = useState<Attachment[]>(
    order.revisions.at(-1).attachments || [],
  );
  const [uploading, setUploading] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <details className="custom-revise">
      <summary>Ajukan perubahan spesifikasi</summary>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (uploading) return;
          setBusy(true);
          try {
            await mutate(`custom-orders/${order.id}/revise`, {
              version: order.version,
              specification: spec,
              attachmentIds: attachments.map((f) => f.id),
              reason,
            });
            await done();
          } catch (e) {
            fail((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <p>
          Revisi membuat versi baru dan memerlukan pemeriksaan ulang. Penawaran
          sebelumnya tetap tersimpan sebagai riwayat.
          {order.acceptedRevision && " Kesepakatan yang disetujui tetap berlaku sampai penawaran perubahan disetujui; tahap produksi tidak diulang."}
        </p>
        <SpecFields value={spec} onChange={setSpec} />
        <AttachmentPicker
          value={attachments}
          onChange={setAttachments}
          onBusy={setUploading}
        />
        <label className="field">
          Alasan perubahan
          <textarea
            required
            minLength={3}
            maxLength={2000}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
        <button className="button outline" disabled={busy || uploading}>
          Kirim revisi
        </button>
      </form>
    </details>
  );
}
const emptyTerms = { included: "", excluded: "", estimatedTime: "", timeBasis: "" };
function TermsFields({ value, onChange }: { value: typeof emptyTerms; onChange: (v: typeof emptyTerms) => void }) {
  const labels = { included: "Yang termasuk dalam harga", excluded: "Yang tidak termasuk dalam harga", estimatedTime: "Perkiraan waktu pengerjaan", timeBasis: "Dasar perkiraan waktu" };
  return <div className="custom-fields">{Object.entries(labels).map(([key, label]) => <label className="field" key={key}>{label}<textarea required minLength={3} maxLength={2000} value={value[key as keyof typeof value]} onChange={e => onChange({ ...value, [key]: e.target.value })} /></label>)}</div>;
}
function OfferTerms({ offer }: { offer: any }) {
  return offer.terms ? <dl className="custom-summary">
    <div><dt>Termasuk</dt><dd>{offer.terms.included}</dd></div>
    <div><dt>Tidak termasuk</dt><dd>{offer.terms.excluded}</dd></div>
    <div><dt>Perkiraan pengerjaan</dt><dd>{offer.terms.estimatedTime}</dd></div>
    <div><dt>Dasar perkiraan</dt><dd>{offer.terms.timeBasis}</dd></div>
  </dl> : <p className="custom-muted">Penawaran lama: cakupan dan perkiraan waktu belum tercatat secara terstruktur.</p>;
}
function CostEditor({
  order,
  done,
  fail,
}: {
  order: any;
  done: () => Promise<void>;
  fail: (s: string) => void;
}) {
  const mutate = useCustomMutation();
  const latest = order.revisions.at(-1);
  const [costs, setCosts] = useState<CostInput | null>(latest.costs || null);
  const [internalNote, setInternalNote] = useState(latest.internalNote || "");
  const [publicNote, setPublicNote] = useState("");
  const [terms, setTerms] = useState(emptyTerms);
  const [busy, setBusy] = useState(false);
  let result: ReturnType<typeof calculateJobCost> | null = null;
  let invalid = "";
  if (costs) {
    try {
      result = calculateJobCost(costs);
    } catch {
      invalid =
        "Lengkapi sumber/tanggal, gunakan nilai positif, satuan harga yang sama, dan pembagi overhead lebih dari nol.";
    }
  }
  const updateLine = (
    index: number,
    key: string,
    value: string | number | boolean,
  ) =>
    setCosts(
      (old) =>
        old && {
          ...old,
          materials: old.materials.map((m, i) =>
            i === index ? { ...m, [key]: value } : m,
          ),
        },
    );
  async function save(publish: boolean) {
    setBusy(true);
    try {
      await mutate(`admin/custom-orders/${order.id}/review`, {
        version: order.version,
        costs,
        internalNote,
        publicNote,
        publish,
        terms,
      });
      await done();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="custom-cost">
      <div className="custom-section-heading">
        <div>
          <span className="eyebrow">KHUSUS PENGELOLA</span>
          <h3>Lembar biaya pesanan</h3>
        </div>
        <button
          className="button outline"
          onClick={() => setCosts(structuredClone(sampleCost))}
        >
          Muat contoh draf
        </button>
      </div>
      <p className="custom-muted">
        Contoh sintetis dari draf 15 Oktober 2026. Kuantitas belum terkait
        desain lemari tertentu. Periksa semua input sebelum menawarkan; jangan
        hitung bahan finishing dan aksesori dua kali dalam overhead.
      </p>
      {!costs ? (
        <p>
          Muat contoh untuk memulai simulasi, lalu sesuaikan kebutuhan bahan dan
          tenaga kerja hasil pemeriksaan.
        </p>
      ) : (
        <>
          <h4>Bahan langsung</h4>
          {costs.materials.map((m, index) => (
            <div className="custom-material" key={index}>
              <div className="custom-fields">
                <label className="field">
                  Bahan
                  <input
                    value={m.name}
                    onChange={(e) => updateLine(index, "name", e.target.value)}
                  />
                </label>
                <label className="field">
                  Kuantitas
                  <input
                    type="number"
                    min="0.001"
                    step="any"
                    value={m.quantity}
                    onChange={(e) =>
                      updateLine(index, "quantity", Number(e.target.value))
                    }
                  />
                </label>
                <label className="field">
                  Satuan
                  <select
                    value={m.unit}
                    onChange={(e) => {
                      updateLine(index, "unit", e.target.value);
                      updateLine(index, "priceUnit", e.target.value);
                    }}
                  >
                    {[
                      "m³",
                      "lembar",
                      "paket",
                      "buah",
                      "liter",
                      "kg",
                      "meter",
                    ].map((u) => (
                      <option key={u}>{u}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  Harga per {m.priceUnit} (Rp)
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={m.unitPrice}
                    onChange={(e) =>
                      updateLine(index, "unitPrice", Number(e.target.value))
                    }
                  />
                </label>
                <label className="field">
                  Sumber harga
                  <input
                    value={m.source}
                    onChange={(e) =>
                      updateLine(index, "source", e.target.value)
                    }
                  />
                </label>
                <label className="field">
                  Tanggal sumber
                  <input
                    type="date"
                    value={m.date}
                    onChange={(e) => updateLine(index, "date", e.target.value)}
                  />
                </label>
                <label className="custom-check">
                  <input
                    type="checkbox"
                    checked={m.simulated}
                    onChange={(e) =>
                      updateLine(index, "simulated", e.target.checked)
                    }
                  />
                  Asumsi simulasi
                </label>
              </div>
              <button
                className="text-link"
                onClick={() =>
                  setCosts({
                    ...costs,
                    materials: costs.materials.filter((_, i) => i !== index),
                  })
                }
              >
                Hapus bahan
              </button>
            </div>
          ))}
          <button
            className="button outline"
            onClick={() =>
              setCosts({
                ...costs,
                materials: [
                  ...costs.materials,
                  {
                    name: "Bahan tambahan",
                    quantity: 1,
                    unit: "buah",
                    priceUnit: "buah",
                    unitPrice: 0,
                    source: "Asumsi simulasi",
                    date: new Date().toISOString().slice(0, 10),
                    simulated: true,
                  },
                ],
              })
            }
          >
            Tambah bahan <span>+</span>
          </button>
          <h4>Tenaga kerja & overhead</h4>
          <div className="custom-fields">
            {(
              [
                ["hours", "Total jam-orang"],
                ["hourlyRate", "Tarif upah per jam-orang (Rp)"],
              ] as const
            ).map(([k, label]) => (
              <label className="field" key={k}>
                {label}
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={costs.labor[k]}
                  onChange={(e) =>
                    setCosts({
                      ...costs,
                      labor: { ...costs.labor, [k]: Number(e.target.value) },
                    })
                  }
                />
              </label>
            ))}
            {(
              [
                ["budget", "Anggaran overhead (Rp)"],
                ["plannedHours", "Rencana aktivitas periode (jam-orang)"],
              ] as const
            ).map(([k, label]) => (
              <label className="field" key={k}>
                {label}
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={costs.overhead[k]}
                  onChange={(e) =>
                    setCosts({
                      ...costs,
                      overhead: {
                        ...costs.overhead,
                        [k]: Number(e.target.value),
                      },
                    })
                  }
                />
              </label>
            ))}
            <label className="field">
              Periode anggaran & aktivitas
              <input
                value={costs.overhead.period}
                onChange={(e) =>
                  setCosts({
                    ...costs,
                    overhead: { ...costs.overhead, period: e.target.value },
                  })
                }
              />
            </label>
            <label className="field">
              Markup atas biaya (%)
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={costs.markupPercent}
                onChange={(e) =>
                  setCosts({ ...costs, markupPercent: Number(e.target.value) })
                }
              />
            </label>
            {(["labor", "overhead"] as const).map((part) => (
              <fieldset key={part}>
                <legend>
                  Sumber {part === "labor" ? "tenaga kerja" : "overhead"}
                </legend>
                <label className="field">
                  Keterangan sumber
                  <input
                    value={costs[part].source}
                    onChange={(e) =>
                      setCosts({
                        ...costs,
                        [part]: { ...costs[part], source: e.target.value },
                      })
                    }
                  />
                </label>
                <label className="field">
                  Tanggal
                  <input
                    type="date"
                    value={costs[part].date}
                    onChange={(e) =>
                      setCosts({
                        ...costs,
                        [part]: { ...costs[part], date: e.target.value },
                      })
                    }
                  />
                </label>
                <label className="custom-check">
                  <input
                    type="checkbox"
                    checked={costs[part].simulated}
                    onChange={(e) =>
                      setCosts({
                        ...costs,
                        [part]: { ...costs[part], simulated: e.target.checked },
                      })
                    }
                  />
                  Asumsi simulasi
                </label>
              </fieldset>
            ))}
          </div>
          {invalid && <p role="alert">{invalid}</p>}
          {result && (
            <div className="custom-totals">
              <p>
                Bahan langsung <strong>{money(result.materials)}</strong>
              </p>
              <p>
                Tenaga kerja langsung <strong>{money(result.labor)}</strong>
              </p>
              <p>
                Tarif overhead{" "}
                <strong>{money(result.overheadRate)} / jam-orang</strong>
              </p>
              <p>
                Overhead dibebankan <strong>{money(result.overhead)}</strong>
              </p>
              <p>
                Biaya produksi <strong>{money(result.production)}</strong>
              </p>
              <p>
                Markup {costs.markupPercent}%{" "}
                <strong>{money(result.markup)}</strong>
              </p>
              <p className="custom-total">
                Penawaran simulasi <strong>{money(result.offer)}</strong>
              </p>
              <small>
                Pembulatan ke rupiah per baris bahan, tenaga kerja, dan
                overhead. Markup berbeda dari margin dan bukan laba bersih.
                Biaya aktual belum tersedia.
              </small>
            </div>
          )}
          <label className="field">
            Hasil pemeriksaan internal
            <textarea
              value={internalNote}
              onChange={(e) => setInternalNote(e.target.value)}
              placeholder="Kelayakan spesifikasi dan dasar kebutuhan bahan/jam kerja"
            />
          </label>
          <label className="field">
            Catatan penawaran untuk pelanggan
            <textarea
              value={publicNote}
              onChange={(e) => setPublicNote(e.target.value)}
              placeholder="Jelaskan spesifikasi yang ditawarkan dan hal yang perlu dikonfirmasi"
            />
          </label>
          <TermsFields value={terms} onChange={setTerms} />
          <div className="inline-actions">
            <button
              className="button outline"
              disabled={
                busy ||
                !result ||
                internalNote.trim().length < 3 ||
                publicNote.trim().length < 3
              }
              onClick={() => save(false)}
            >
              Simpan pemeriksaan
            </button>
            <button
              className="button dark"
              disabled={
                busy ||
                !result ||
                internalNote.trim().length < 3 ||
                publicNote.trim().length < 3
              }
              onClick={() => save(true)}
            >
              Kirim penawaran
            </button>
          </div>
        </>
      )}
    </div>
  );
}
function WorkflowActions({ order, admin, done, fail }: { order: any; admin: boolean; done: () => Promise<void>; fail: (message: string) => void }) {
  const mutate = useCustomMutation();
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const [offerAmount, setOfferAmount] = useState("");
  const [offerNote, setOfferNote] = useState("");
  const [terms, setTerms] = useState(emptyTerms);
  async function act(action: string, data: object = {}) {
    if (busy) return;
    setBusy(true);
    try { await mutate(`${admin ? "admin/" : ""}custom-orders/${order.id}/${action}`, { version: order.version, ...data }); await done(); }
    catch (e) { fail((e as Error).message); }
    finally { setBusy(false); }
  }
  const last = order.revisions.at(-1);
  return <>
    {last.clarification?.map((c: any, n: number) => <div className="custom-history-item" key={n}><p><strong>Klarifikasi pengelola:</strong> {c.question}</p>{c.answer && <p><strong>Jawaban pelanggan:</strong> {c.answer}</p>}</div>)}
    {last.rejection && <p role="status">Alasan penolakan: {last.rejection.reason}. {order.acceptedRevision ? "Kesepakatan sebelumnya tetap berlaku." : "Tidak memulai produksi."}</p>}
    {last.decision?.status === "declined" && <p role="status">Tanggapan pelanggan: {last.decision.reason}. Penolakan ini tidak membatalkan kesepakatan sebelumnya.</p>}
    {admin && order.status === "submitted" && <button className="button outline" disabled={busy} onClick={() => act("start-review")}>Mulai pemeriksaan</button>}
    {((admin && order.status === "reviewed") || (!admin && ["clarification", "offered"].includes(order.status))) && <details className="custom-revise">
      <summary>{admin ? "Klarifikasi atau tolak permintaan" : order.status === "clarification" ? "Jawab klarifikasi" : "Tolak penawaran"}</summary>
      <form onSubmit={e => { e.preventDefault(); void act(admin ? "clarify" : order.status === "clarification" ? "answer" : "decline", admin ? { question: text } : order.status === "clarification" ? { answer: text } : { reason: text }); }}>
        <label className="field">{admin ? "Pertanyaan atau alasan penolakan" : order.status === "clarification" ? "Jawaban Anda" : "Alasan menolak penawaran"}<textarea required minLength={3} maxLength={2000} value={text} onChange={e => setText(e.target.value)} /></label>
        <div className="inline-actions"><button className="button outline" disabled={busy}>{admin ? "Minta klarifikasi" : order.status === "clarification" ? "Kirim jawaban" : "Kirim penolakan"}</button>
          {admin && <button type="button" className="button outline" disabled={busy || text.trim().length < 3} onClick={() => act("reject", { reason: text })}>Tolak permintaan</button>}</div>
      </form>
    </details>}
    {admin && order.status === "reviewed" && <details className="custom-revise"><summary>Susun penawaran manual</summary>
      <form onSubmit={e => { e.preventDefault(); void act("offer", { amount: Number(offerAmount), publicNote: offerNote, terms }); }}>
        <p>Harga ditentukan pengelola untuk spesifikasi versi ini. Pengiriman penawaran belum memulai produksi.</p>
        <label className="field">Total penawaran (IDR)<input type="number" required min={0} max={1000000000} step={1} value={offerAmount} onChange={e => setOfferAmount(e.target.value)} /></label>
        <label className="field">Catatan penawaran<textarea required minLength={3} maxLength={2000} value={offerNote} onChange={e => setOfferNote(e.target.value)} /></label>
        <TermsFields value={terms} onChange={setTerms} />
        <button className="button dark" disabled={busy}>Kirim penawaran manual</button>
      </form>
    </details>}
  </>;
}
export default function CustomOrders({ admin = false }: { admin?: boolean }) {
  const mutate = useCustomMutation();
  const [orders, setOrders] = useState<any[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(!admin);
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const endpoint = admin ? "admin/custom-orders" : "custom-orders";
  async function load() {
    const data = await api(endpoint);
    setOrders(data.items);
    setAuthorized(true);
  }
  useEffect(() => {
    let live = true;
    api(endpoint)
      .then((data) => {
        if (live) {
          setOrders(data.items);
          setAuthorized(true);
        }
      })
      .catch((e) => {
        if (live) setMessage(e.message);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [endpoint]);
  return (
    <section className="section custom-page">
      <span className="eyebrow">
        {admin ? "RUANG KERJA PENGELOLA" : "SETIAP DETAIL TERCATAT"}
      </span>
      <h1>{admin ? "Pesanan & perhitungan." : "Pesanan saya."}</h1>
      <p className="custom-lead">
        {admin
          ? "Periksa spesifikasi, susun biaya per pesanan, lalu kirimkan penawaran."
          : "Pantau pemeriksaan, tinjau penawaran, dan temukan setiap versi rancangan Anda."}
      </p>
      <p className="custom-muted">
        Prototipe simulasi · Persetujuan tidak memulai produksi atau pembayaran.{" "}
        {admin
          ? "Rincian biaya internal hanya tersedia untuk pengelola."
          : "Masuk atau daftar akun agar pesanan dapat diakses kembali dari perangkat lain."}
      </p>
      {message && (
        <p className="notice" role="alert">
          {message}
        </p>
      )}
      {loading ? (
        <p role="status">Memuat pesanan…</p>
      ) : !authorized ? (
        <form
          className="custom-panel custom-login"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await api("auth/admin", "POST", { key });
              setKey("");
              setMessage("");
              await load();
            } catch (e) {
              setMessage((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <h2>Masuk pengelola</h2>
          <p>Gunakan kunci staf yang dikonfigurasi pada server lokal.</p>
          <label className="field">
            Kunci staf
            <input
              type="password"
              required
              autoComplete="current-password"
              value={key}
              onChange={(e) => setKey(e.target.value)}
            />
          </label>
          <button disabled={busy} className="button dark">
            Masuk pengelola
          </button>
        </form>
      ) : (
        <>
          <div className="inline-actions">
            {admin && <a className="button dark" href="/admin/usaha">Pembayaran, produksi & pengaturan usaha</a>}
            <button
              className="button outline"
              onClick={async () => {
                try {
                  await load();
                  setMessage("Daftar diperbarui.");
                } catch (e) {
                  setMessage((e as Error).message);
                }
              }}
            >
              Perbarui daftar <span>↻</span>
            </button>
            {!admin && (
              <a className="button dark" href="/custom-order">
                Ajukan lemari baru
              </a>
            )}
          </div>
          {!orders.length && (
            <div className="custom-empty">
              <h2>Belum ada permintaan.</h2>
              <p>
                {admin
                  ? "Permintaan pelanggan akan muncul di sini."
                  : "Mulai dengan ukuran dan detail lemari yang Anda inginkan."}
              </p>
            </div>
          )}
          {orders.map((o) => {
            const last = o.revisions.at(-1);
            const accepted = [...o.revisions].reverse().find((r: any) => r.decision?.status === "approved");
            return (
              <article className="custom-panel custom-order" key={o.id}>
                <div className="custom-section-heading">
                  <div>
                    <span className="eyebrow">
                      #{o.id.slice(0, 8)} · VERSI {last.number}
                    </span>
                    <h2>{last.specification.model}</h2>
                    <p>{o.customer}</p>
                  </div>
                  <span className={`custom-status status-${o.status}`}>
                    {statusLabel[o.status]}
                  </span>
                </div>
                <SpecSummary spec={last.specification} />
                <p className="custom-muted">Diperbarui: {new Date(o.updatedAt || o.createdAt).toLocaleString("id-ID")}</p>
                {accepted && accepted.number !== last.number && <div className="custom-offer"><span className="eyebrow">KESEPAKATAN BERLAKU · VERSI {accepted.number}</span><h3>{money(accepted.decision.amount)}</h3><SpecSummary spec={accepted.specification} /><p>Versi baru masih merupakan usulan perubahan. Kesepakatan ini tetap berlaku sampai perubahan disetujui.</p></div>}
                <Fulfillment kind="customOrder" id={o.id} admin={admin} key={o.id+o.version} />
                <WorkflowActions order={o} admin={admin} done={load} fail={setMessage} key={`workflow-${o.id}-${o.version}`} />
                <AttachmentList
                  files={last.attachments}
                  orderId={o.id}
                  admin={admin}
                />
                {last.offer && (
                  <div className="custom-offer">
                    <span className="eyebrow">
                      PENAWARAN SIMULASI · VERSI {last.number}
                    </span>
                    <h3>{money(last.offer.amount)}</h3>
                    <p>{last.offer.note}</p>
                    <small>{last.offer.exclusions}</small>
                    <OfferTerms offer={last.offer} />
                    {!admin && o.status === "offered" && (
                      <button
                        className="button dark"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            await mutate(`custom-orders/${o.id}/approve`, {
                              version: o.version,
                            });
                            await load();
                            setMessage(
                              "Penawaran disetujui. Versi spesifikasi dan harga dikunci.",
                            );
                          } catch (e) {
                            setMessage((e as Error).message);
                          } finally {
                            setBusy(false);
                          }
                        }}
                      >
                        Setujui penawaran versi {last.number} <span>✓</span>
                      </button>
                    )}
                  </div>
                )}
                {admin && o.status === "reviewed" && (
                  <CostEditor
                    key={o.version}
                    order={o}
                    done={load}
                    fail={setMessage}
                  />
                )}
                {!admin && ["submitted", "reviewed", "offered", "approved", "declined"].includes(o.status) && (
                  <Revise
                    key={o.version}
                    order={o}
                    done={load}
                    fail={setMessage}
                  />
                )}
                <details className="custom-history">
                  <summary>
                    Riwayat spesifikasi & penawaran ({o.revisions.length} versi)
                  </summary>
                  {o.revisions.map((r: any) => (
                    <div className="custom-history-item" key={r.number}>
                      <h3>
                        Versi {r.number} ·{" "}
                        {new Date(r.submittedAt).toLocaleString("id-ID")}
                      </h3>
                      <p>{r.reason}</p>
                      <SpecSummary spec={r.specification} />
                      <AttachmentList
                        files={r.attachments}
                        orderId={o.id}
                        admin={admin}
                      />
                      <p>
                        Penawaran:{" "}
                        {r.offer ? money(r.offer.amount) : "Belum diterbitkan"}
                        {r.decision?.status === "approved" ? " · Disetujui pelanggan" : r.decision?.status === "declined" ? " · Ditolak pelanggan" : ""}
                      </p>
                      {r.offer && <OfferTerms offer={r.offer} />}
                      {r.clarification?.map((c: any, n: number) => <p key={n}>Klarifikasi: {c.question} — Jawaban: {c.answer || "Belum dijawab"}</p>)}
                      {r.rejection && <p>Penolakan pengelola: {r.rejection.reason}</p>}
                      {r.decision?.reason && <p>Tanggapan pelanggan: {r.decision.reason}</p>}
                      {admin &&
                        r.reviews?.map((review: any, index: number) => (
                          <details key={index}>
                            <summary>
                              Pemeriksaan internal {index + 1} ·{" "}
                              {new Date(review.at).toLocaleString("id-ID")}
                            </summary>
                            <p>{review.internalNote}</p>
                            <p>
                              Biaya produksi{" "}
                              {money(review.calculation.production)} · Penawaran{" "}
                              {money(review.calculation.offer)}
                            </p>
                            <pre className="custom-record">
                              {JSON.stringify(review.costs, null, 2)}
                            </pre>
                          </details>
                        ))}
                    </div>
                  ))}
                  {o.history?.map((event: any, n: number) => <p className="custom-muted" key={`event-${n}`}>
                    {new Date(event.at).toLocaleString("id-ID")} · {event.actor} · {({ submitted: "Pengajuan", reviewed: "Pemeriksaan", "start-review": "Pemeriksaan dimulai", clarify: "Klarifikasi diminta", answer: "Klarifikasi dijawab", offered: "Penawaran dikirim", offer: "Penawaran dikirim", revise: "Revisi diajukan", approve: "Penawaran disetujui", reject: "Permintaan ditolak", decline: "Penawaran ditolak" } as Record<string, string>)[event.action] || event.action} · Versi {event.revision}{event.note ? ` — ${event.note}` : ""}
                  </p>)}
                </details>
              </article>
            );
          })}
        </>
      )}
    </section>
  );
}
