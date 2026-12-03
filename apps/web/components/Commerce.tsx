"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { api } from "./store-api";
import { money } from "../../../packages/domain";
import { AttachmentPicker } from "./OrderAttachments";
import type { Attachment } from "../../../packages/domain/attachments";
type Any = Record<string, any>;
const stageLabels: Record<string, string> = {
  waiting: "Menunggu DP",
  producing: "Dalam produksi",
  ready: "Siap dikirim / diambil",
  shipped: "Dikirim / diserahkan",
  completed: "Selesai",
};
const settingLabels: Record<string, string> = {
  bank: "Nama bank",
  accountNumber: "Nomor rekening",
  accountName: "Nama pemilik rekening",
  depositPercent: "DP (%)",
  deliveryAreas: "Wilayah layanan pengiriman",
  deliveryTerms: "Ketentuan & perhitungan ongkir",
  installationTerms: "Ketentuan pemasangan",
  hours: "Jam kunjungan",
  mapsUrl: "Tautan Google Maps",
  changesPolicy: "Ketentuan perubahan / pembatalan",
  damagePolicy: "Penanganan barang rusak & garansi",
};
function Fields({
  value,
  set,
  labels,
}: {
  value: Any;
  set: (v: Any) => void;
  labels: Record<string, string>;
}) {
  return (
    <div className="commerce-fields">
      {Object.entries(labels).map(([key, label]) => (
        <label key={key}>
          {label}
          <input
            type={typeof value[key] === "number" ? "number" : "text"}
            min="0"
            maxLength={2000}
            value={value[key] ?? ""}
            onChange={(e) =>
              set({
                ...value,
                [key]:
                  typeof value[key] === "number"
                    ? Number(e.target.value)
                    : e.target.value,
              })
            }
          />
        </label>
      ))}
    </div>
  );
}
function useAction() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(work: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try {
      await work();
      setMessage("Perubahan tersimpan.");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return { message, busy, run };
}
export function Fulfillment({
  id,
  kind,
  admin = false,
}: {
  id: string;
  kind: "order" | "customOrder";
  admin?: boolean;
}) {
  const endpoint = `${admin ? "admin/" : ""}commerce/orders/${kind}/${id}`;
  const [data, setData] = useState<Any | null>(null);
  const [files, setFiles] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [addresses, setAddresses] = useState<Any[]>([]);
  const { message, busy, run } = useAction();
  const [bill, setBill] = useState<Any>({
    shipping: 0,
    installation: 0,
    depositPercent: 30,
    note: "",
  });
  const [delivery, setDelivery] = useState<Any>({
    method: "delivery",
    name: "",
    phone: "",
    address: "",
  });
  useEffect(() => {
    api(endpoint)
      .then((d) => {
        setData(d);
        if (d.delivery) setDelivery(d.delivery);
        if (d.billing) setBill(d.billing);
      })
      .catch(() => setData({ error: true }));
    if (!admin)
      api("commerce/profile")
        .then((d) => setAddresses(d.addresses))
        .catch(() => {});
  }, [endpoint, admin]);
  const save = (action: string, body: Any) =>
    run(async () => {
      const d = await api(endpoint + "/" + action, "POST", {
        ...body,
        version: data?.version,
      });
      setData(d);
      if (action === "payment") setFiles([]);
    });
  if (!data) return <p role="status">Memuat pembayaran dan pengiriman…</p>;
  if (data.error)
    return (
      <p role="alert">Data belum dapat dimuat. Silakan muat ulang halaman.</p>
    );
  if (!data.eligible)
    return (
      <p className="commerce-muted">
        Pembayaran dan produksi tersedia setelah penawaran disetujui pelanggan.
      </p>
    );
  const paid = data.payments
    .filter((p: Any) => p.status === "verified")
    .reduce((sum: number, p: Any) => sum + p.amount, 0);
  const remaining = data.billing ? data.billing.total - paid : 0;
  return (
    <section className="commerce-panel">
      <span className="eyebrow">PEMBAYARAN & PENGERJAAN</span>
      <h3>{stageLabels[data.stage]}</h3>
      <ol className="commerce-timeline">
        {Object.entries(stageLabels).map(([key, label]) => (
          <li
            key={key}
            className={key === data.stage ? "current" : ""}
            aria-current={key === data.stage ? "step" : undefined}
          >
            {label}
          </li>
        ))}
      </ol>
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
      {data.billing ? (
        <div className="commerce-summary">
          <div>
            <small>Total tagihan</small>
            <strong>{money(data.billing.total)}</strong>
          </div>
          <div>
            <small>DP yang disepakati</small>
            <strong>{money(data.billing.deposit)}</strong>
          </div>
          <div>
            <small>Terverifikasi</small>
            <strong>{money(paid)}</strong>
          </div>
          <div>
            <small>Sisa pembayaran</small>
            <strong>{money(remaining)}</strong>
          </div>
          <p>
            Nilai pesanan {money(data.billing.base)} + biaya pengiriman tambahan{" "}
            {money(data.billing.shipping)} + pemasangan tambahan{" "}
            {money(data.billing.installation)}.
          </p>
          <p>
            Transfer ke{" "}
            <strong>
              {data.billing.bank} · {data.billing.accountNumber}
            </strong>
            , a.n. {data.billing.accountName}. {data.billing.note}
          </p>
        </div>
      ) : (
        <p>
          Pengelola belum menerbitkan instruksi pembayaran. Jangan melakukan
          transfer sebelum tagihan tersedia.
        </p>
      )}
      {admin && !data.payments.length && data.stage === "waiting" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save("billing", bill);
          }}
        >
          <h4>Terbitkan tagihan & DP</h4>
          <p>
            Nilai pesanan: {money(data.base || 0)}. Untuk pesanan katalog, nilai
            ini sudah termasuk ongkir/pemasangan saat checkout; isi hanya biaya
            tambahan yang disepakati.
          </p>
          <Fields
            value={bill}
            set={setBill}
            labels={{
              shipping: "Tambahan ongkir (Rp)",
              installation: "Tambahan pemasangan (Rp)",
              depositPercent: "DP (%)",
              note: "Catatan kesepakatan",
            }}
          />
          <button className="button dark" disabled={busy}>
            Simpan tagihan
          </button>
        </form>
      )}
      {!admin &&
        data.billing &&
        remaining > 0 &&
        !data.payments.some((p: Any) => p.status === "pending") && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              save("payment", {
                amount: Number(f.get("amount")),
                note: String(f.get("note")),
                attachmentIds: files.map((f) => f.id),
              });
            }}
          >
            <h4>Kirim bukti transfer</h4>
            <p>
              Bukti akan diperiksa pengelola. Unggahan belum berarti pembayaran
              diterima.
            </p>
            <label>
              Jumlah ditransfer (Rp)
              <input
                name="amount"
                type="number"
                min="1"
                max={remaining}
                required
              />
            </label>
            <label>
              Catatan transfer
              <input name="note" maxLength={2000} />
            </label>
            <AttachmentPicker
              value={files}
              onChange={setFiles}
              onBusy={setUploading}
            />
            <button
              className="button dark"
              disabled={busy || uploading || !files.length || files.length > 3}
            >
              Kirim bukti pembayaran
            </button>
            <small>Maksimal 3 file bukti per pembayaran.</small>
          </form>
        )}
      {data.payments.map((p: Any) => (
        <div className="commerce-payment" key={p.id}>
          <strong>
            {money(p.amount)} ·{" "}
            {
              {
                pending: "Menunggu verifikasi",
                verified: "Diterima",
                rejected: "Ditolak",
              }[p.status as string]
            }
          </strong>
          <p>
            {p.note} {p.reviewNote}
          </p>
          {p.files.map((file: Any) => (
            <button
              key={file.id}
              type="button"
              className="button outline"
              onClick={() =>
                run(async () => {
                  const f = await api(endpoint + "/files/" + file.id);
                  const bytes = Uint8Array.from(atob(f.base64), (c) =>
                    c.charCodeAt(0),
                  );
                  const url = URL.createObjectURL(
                    new Blob([bytes], { type: f.mime }),
                  );
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = f.name;
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 10000);
                })
              }
            >
              Unduh {file.name}
            </button>
          ))}
          {admin && p.status === "pending" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                save("verify", {
                  id: p.id,
                  status: f.get("status"),
                  note: f.get("note"),
                });
              }}
            >
              <label>
                Hasil pemeriksaan
                <select name="status">
                  <option value="verified">Terima — dana sudah masuk</option>
                  <option value="rejected">Tolak bukti</option>
                </select>
              </label>
              <label>
                Catatan verifikasi
                <input name="note" required minLength={3} />
              </label>
              <button className="button dark" disabled={busy}>
                Simpan verifikasi
              </button>
            </form>
          )}
        </div>
      ))}
      <h4>Pengiriman atau pengambilan</h4>
      {!admin && !["shipped", "completed"].includes(data.stage) ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save("delivery", delivery);
          }}
        >
          {!!addresses.length && (
            <label>
              Gunakan alamat tersimpan
              <select
                defaultValue=""
                onChange={(e) => {
                  const a = addresses[Number(e.target.value)];
                  if (a)
                    setDelivery({
                      ...delivery,
                      name: a.name,
                      phone: a.phone,
                      address: [a.address, a.city, a.postcode].join(", "),
                    });
                }}
              >
                <option value="" disabled>
                  Pilih alamat
                </option>
                {addresses.map((a, n) => (
                  <option key={n} value={n}>
                    {a.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Metode
            <select
              value={delivery.method}
              onChange={(e) =>
                setDelivery({ ...delivery, method: e.target.value })
              }
            >
              <option value="delivery">Dikirim ke alamat</option>
              <option value="pickup">Diambil di bengkel</option>
            </select>
          </label>
          <Fields
            value={delivery}
            set={setDelivery}
            labels={{
              name: "Nama penerima / pengambil",
              phone: "Nomor WhatsApp",
              address:
                delivery.method === "pickup"
                  ? "Catatan pengambilan dan alamat kontak"
                  : "Alamat lengkap pengiriman",
            }}
          />
          <button className="button outline" disabled={busy}>
            Simpan tujuan
          </button>
        </form>
      ) : (
        <p>
          {data.delivery
            ? `${data.delivery.method === "pickup" ? "Ambil di bengkel" : "Kirim ke alamat"}: ${data.delivery.name} · ${data.delivery.phone} · ${data.delivery.address}`
            : "Pelanggan belum mengisi tujuan."}
        </p>
      )}
      {data.tracking && (
        <p>
          <strong>Informasi pengiriman:</strong> {data.tracking}
        </p>
      )}
      {admin && data.stage !== "completed" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            save("progress", {
              stage: {
                waiting: "producing",
                producing: "ready",
                ready: "shipped",
                shipped: "completed",
              }[data.stage as string],
              note: f.get("note"),
              tracking: f.get("tracking"),
            });
          }}
        >
          <h4>Perbarui progres</h4>
          <label>
            Catatan untuk pelanggan
            <input name="note" required minLength={3} />
          </label>
          <label>
            Kurir / resi / serah terima
            <input name="tracking" defaultValue={data.tracking || ""} />
          </label>
          <button className="button dark" disabled={busy}>
            Lanjut ke{" "}
            {
              stageLabels[
                (
                  {
                    waiting: "producing",
                    producing: "ready",
                    ready: "shipped",
                    shipped: "completed",
                  } as Any
                )[data.stage]
              ]
            }
          </button>
        </form>
      )}
      <details>
        <summary>Riwayat pembayaran & pengerjaan</summary>
        {data.history.map((h: Any, n: number) => (
          <p key={n}>
            {new Date(h.at).toLocaleString("id-ID")} · {h.actor} ·{" "}
            {
              (
                {
                  billing: "Tagihan diterbitkan",
                  payment: "Bukti dikirim",
                  verify: "Bukti diperiksa",
                  delivery: "Tujuan disimpan",
                  progress: "Progres diperbarui",
                } as Any
              )[h.action]
            }{" "}
            — {h.note}
          </p>
        ))}
      </details>
    </section>
  );
}
async function photo(file: File) {
  if (file.size > 5 * 1024 * 1024) throw new Error("Foto maksimal 5 MB.");
  const base64 = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1]);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
  return (
    await api("admin/commerce/media", "POST", {
      name: file.name,
      mime: file.type,
      base64,
    })
  ).url;
}
function ProductEditor({ product }: { product: Any }) {
  const [v, set] = useState<Any>({
    saleMode: "custom",
    stock: 0,
    confirmedPrice: 0,
    realPhoto: "",
    materialInfo: "",
    leadTime: "",
    verified: false,
    ...product,
  });
  const { busy, message, run } = useAction();
  return (
    <details className="commerce-panel">
      <summary>
        {product.name} ·{" "}
        {v.verified ? "Terverifikasi" : "Data demo / belum dikonfirmasi"}
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            await api("admin/commerce/products/" + product.id, "POST", v);
          });
        }}
      >
        <label>
          Jenis penjualan
          <select
            value={v.saleMode}
            onChange={(e) => set({ ...v, saleMode: e.target.value })}
          >
            <option value="custom">
              Dibuat sesuai pesanan — perlu penawaran
            </option>
            <option value="ready">Produk siap jual — konfirmasi stok</option>
          </select>
        </label>
        <Fields
          value={v}
          set={set}
          labels={{
            stock: "Stok tersedia",
            confirmedPrice: "Harga produk standar terkonfirmasi (Rp)",
            materialInfo: "Bahan & finishing",
            leadTime: "Estimasi pengerjaan / pengiriman",
            description: "Deskripsi produk",
          }}
        />
        <label>
          Foto asli produk
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) run(async () => set({ ...v, realPhoto: await photo(f) }));
            }}
          />
        </label>
        {v.realPhoto && (
          <img
            className="commerce-photo"
            src={v.realPhoto}
            alt={product.name}
          />
        )}
        <label>
          <input
            type="checkbox"
            checked={v.verified}
            onChange={(e) => set({ ...v, verified: e.target.checked })}
          />{" "}
          Saya sudah memeriksa foto, bahan, dan harga asli
        </label>
        <button className="button dark" disabled={busy}>
          Simpan produk
        </button>
        {message && <p role="status">{message}</p>}
      </form>
    </details>
  );
}
export function BusinessAdmin() {
  const [settings, setSettings] = useState<Any | null>(null);
  const [orders, setOrders] = useState<Any[]>([]);
  const [products, setProducts] = useState<Any[]>([]);
  const [open, setOpen] = useState("");
  const [tab, setTab] = useState("orders");
  const [authorized, setAuthorized] = useState(false);
  const [filter, setFilter] = useState("");
  const { message, busy, run } = useAction();
  const load = async () => {
    const [o, s, p] = await Promise.all([
      api("admin/commerce/orders"),
      api("admin/commerce/settings"),
      api("admin/commerce/products"),
    ]);
    setOrders(o);
    setSettings({ ...s, depositPercent: s.depositPercent || 30 });
    setProducts(p);
    setAuthorized(true);
  };
  useEffect(() => {
    load().catch(() => {});
  }, []);
  return (
    <section className="section commerce-page">
      <span className="eyebrow">RUANG KERJA LANCAR JAYA</span>
      <h1>Usaha dalam satu tempat.</h1>
      <p>Kelola produk, pembayaran, progres, dan informasi usaha.</p>
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
      {!authorized ? (
        <form
          className="commerce-panel"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            run(async () => {
              await api("auth/admin", "POST", { key: f.get("key") });
              await load();
            });
          }}
        >
          <label>
            Kunci pengelola
            <input name="key" type="password" required />
          </label>
          <button disabled={busy} className="button dark">
            Masuk pengelola
          </button>
        </form>
      ) : (
        <>
          <div className="inline-actions">
            {[
              ["orders", "Pesanan"],
              ["products", "Produk asli"],
              ["settings", "Pengaturan usaha"],
            ].map(([k, l]) => (
              <button
                key={k}
                className={`button ${tab === k ? "dark" : "outline"}`}
                onClick={() => setTab(k)}
              >
                {l}
              </button>
            ))}
            <Link className="button outline" href="/admin/custom-orders">
              Penawaran & biaya JOC
            </Link>
          </div>
          {tab === "orders" && (
            <>
              <div className="commerce-summary">
                <div>
                  <small>Seluruh pesanan</small>
                  <strong>{orders.length}</strong>
                </div>
                <div>
                  <small>Permintaan perlu ditinjau</small>
                  <strong>
                    {orders.filter((o) => o.status === "submitted").length}
                  </strong>
                </div>
              </div>
              <label>
                Cari nomor atau nama pelanggan
                <input
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                />
              </label>
              <button className="button outline" onClick={() => run(load)}>
                Perbarui daftar
              </button>
              {orders
                .filter((o) =>
                  `${o.id} ${o.name}`
                    .toLowerCase()
                    .includes(filter.toLowerCase()),
                )
                .map((o) => (
                  <article className="commerce-panel" key={o.id}>
                    <button
                      className="commerce-order-toggle"
                      aria-expanded={open === o.id}
                      onClick={() => setOpen(open === o.id ? "" : o.id)}
                    >
                      <strong>{o.name || "Pelanggan"}</strong>
                      <span>
                        #{o.id.slice(0, 8)} ·{" "}
                        {o.kind === "customOrder"
                          ? "Pesanan kustom"
                          : "Pesanan katalog"}
                      </span>
                      <small>
                        {new Date(o.createdAt).toLocaleString("id-ID")}
                      </small>
                    </button>
                    {open === o.id && (
                      <Fulfillment kind={o.kind} id={o.id} admin />
                    )}
                  </article>
                ))}
            </>
          )}
          {tab === "products" && (
            <>
              <p>
                Unggah foto asli dan masukkan informasi yang telah dikonfirmasi.
                Data konsep lama tetap tersedia sampai penggantinya siap.
              </p>
              {products.map((p) => (
                <ProductEditor key={p.id} product={p} />
              ))}
            </>
          )}
          {tab === "settings" && settings && (
            <form
              className="commerce-panel"
              onSubmit={(e) => {
                e.preventDefault();
                run(async () => {
                  await api("admin/commerce/settings", "POST", settings);
                });
              }}
            >
              <h2>Informasi & ketentuan usaha</h2>
              <p>
                Boleh dilengkapi paling akhir. Rekening kosong membuat
                penerbitan tagihan transfer terkunci.
              </p>
              <Fields
                value={settings}
                set={setSettings}
                labels={settingLabels}
              />
              <label>
                Foto asli bengkel
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f)
                      run(async () =>
                        setSettings({
                          ...settings,
                          workshopPhoto: await photo(f),
                        }),
                      );
                  }}
                />
              </label>
              {settings.workshopPhoto && (
                <img
                  className="commerce-photo"
                  src={settings.workshopPhoto}
                  alt="Bengkel Lancar Jaya"
                />
              )}
              <button className="button dark" disabled={busy}>
                Simpan informasi usaha
              </button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
export function BusinessInfo() {
  const [s, set] = useState<Any | null>(null);
  useEffect(() => {
    api("commerce/settings")
      .then(set)
      .catch(() => {});
  }, []);
  if (!s) return null;
  return (
    <section className="commerce-panel">
      <span className="eyebrow">INFORMASI LAYANAN</span>
      <h2>Sebelum Anda memesan.</h2>
      {s.workshopPhoto && (
        <img
          className="commerce-photo"
          src={s.workshopPhoto}
          alt="Foto bengkel Lancar Jaya"
        />
      )}
      <p>Wilayah layanan, ongkir, waktu kunjungan, dan ketentuan pesanan perlu disepakati dengan pengelola. Informasi resmi yang sudah dilengkapi ditampilkan di bawah.</p>
      <div className="commerce-fields">
        {Object.entries(settingLabels)
          .filter(
            ([k]) =>
              ![
                "bank",
                "accountNumber",
                "accountName",
                "depositPercent",
                "mapsUrl",
              ].includes(k) && !!s[k],
          )
          .map(([k, label]) => (
            <div key={k}>
              <h3>{label}</h3>
              <p>
                {s[k] ||
                  "Menunggu informasi resmi dari pengelola. Silakan konfirmasi melalui WhatsApp."}
              </p>
            </div>
          ))}
      </div>
      {s.mapsUrl && (
        <a
          className="button outline"
          href={s.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Buka lokasi di Google Maps
        </a>
      )}
    </section>
  );
}
export function AccountSettings() {
  const [v, set] = useState<Any | null>(null);
  const [code, setCode] = useState("");
  const { busy, message, run } = useAction();
  useEffect(() => {
    api("commerce/profile")
      .then(set)
      .catch(() => {});
  }, []);
  if (!v) return null;
  return (
    <div className="commerce-panel">
      <h2>Profil & alamat saya</h2>
      {message && <p role="status">{message}</p>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            await api("commerce/profile", "POST", v);
          });
        }}
      >
        <Fields value={v} set={set} labels={{ name: "Nama lengkap" }} />
        <p>{v.email}</p>
        {v.addresses.map((a: Any, n: number) => (
          <fieldset key={n}>
            <legend>Alamat {n + 1}</legend>
            <Fields
              value={a}
              set={(a) =>
                set({
                  ...v,
                  addresses: v.addresses.map((old: Any, k: number) =>
                    k === n ? a : old,
                  ),
                })
              }
              labels={{
                label: "Nama alamat",
                name: "Nama penerima",
                phone: "Nomor WhatsApp",
                address: "Alamat lengkap",
                city: "Kecamatan / kota",
                postcode: "Kode pos",
              }}
            />
            <button
              className="button outline"
              type="button"
              onClick={() =>
                set({
                  ...v,
                  addresses: v.addresses.filter((_: Any, k: number) => k !== n),
                })
              }
            >
              Hapus alamat
            </button>
          </fieldset>
        ))}
        <div className="inline-actions">
          <button
            className="button outline"
            type="button"
            disabled={v.addresses.length >= 5}
            onClick={() =>
              set({
                ...v,
                addresses: [
                  ...v.addresses,
                  {
                    label: "",
                    name: v.name,
                    phone: "",
                    address: "",
                    city: "",
                    postcode: "",
                  },
                ],
              })
            }
          >
            Tambah alamat
          </button>
          <button className="button dark" disabled={busy}>
            Simpan profil
          </button>
        </div>
      </form>
      <details>
        <summary>Keamanan akun & pemulihan</summary>
        <p>
          Buat dan simpan kode pemulihan di tempat aman. Kode ini menggantikan
          tautan email selama layanan email belum dikonfigurasi. Kode hanya
          dapat dipakai sekali.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            run(async () => {
              const r = await api("commerce/security", "POST", {
                password: f.get("password"),
                ...(f.get("newPassword")
                  ? { newPassword: f.get("newPassword") }
                  : {}),
              });
              if (r.code) setCode(r.code);
              else location.assign("/akun");
            });
          }}
        >
          <label>
            Kata sandi saat ini
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              minLength={8}
              required
            />
          </label>
          <label>
            Kata sandi baru (kosongkan untuk membuat kode pemulihan)
            <input
              type="password"
              name="newPassword"
              autoComplete="new-password"
              minLength={8}
            />
          </label>
          <button className="button outline" disabled={busy}>
            Simpan keamanan akun
          </button>
        </form>
        {code && (
          <div className="notice">
            <p>
              Simpan kode ini. Membuat kode baru membatalkan kode sebelumnya.
            </p>
            <code style={{ overflowWrap: "anywhere" }}>{code}</code>
          </div>
        )}
      </details>
    </div>
  );
}
export function Recovery() {
  const { busy, message, run } = useAction();
  return (
    <details className="commerce-recovery">
      <summary>Lupa kata sandi?</summary>
      <p>
        Masukkan kode pemulihan yang sebelumnya dibuat di pengaturan akun.
        Pengiriman tautan email belum tersedia.
      </p>
      <form
        onSubmit={(e: FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          run(async () => {
            await api("commerce/recover", "POST", Object.fromEntries(f));
          });
        }}
      >
        <label>
          Email akun yang dipulihkan
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          Kode pemulihan
          <input name="code" required minLength={48} maxLength={48} />
        </label>
        <label>
          Kata sandi baru
          <input
            name="password"
            type="password"
            required
            minLength={8}
            maxLength={128}
            autoComplete="new-password"
          />
        </label>
        <button className="button outline" disabled={busy}>
          Atur ulang kata sandi
        </button>
        {message && <p role="status">{message}</p>}
      </form>
    </details>
  );
}
