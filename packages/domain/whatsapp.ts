import { money, type Configuration } from "./index";

export const orderWhatsAppNumber = "6280000000000";
type OrderSummary = {
  id: string;
  contact: {
    name: string;
    address: string;
    city: string;
    postcode: string;
    notes?: string;
  };
  items: {
    quantity: number;
    quote: { configuration: Configuration; total: number };
  }[];
  subtotal: number;
  shipping: number;
  assembly: number;
  discount?: number;
  giftCredit?: number;
  total: number;
};
export function orderWhatsAppUrl(
  order: OrderSummary,
  names: Record<string, string> = {},
) {
  const labels: Record<string, string> = {
    plywood: "Papan lapis",
    veneer: "Veneer",
    boucle: "Boucle",
    chenille: "Chenille",
    paper: "Kertas",
    open: "Terbuka",
    door: "Pintu",
    drawer: "Laci",
    none: "Tidak ada",
    left: "Kiri",
    right: "Kanan",
    both: "Keduanya",
    feet: "Kaki pendek",
    legs: "Kaki tinggi",
  };
  const lines = [
    "Halo Lancar Jaya, saya ingin mengonfirmasi pesanan dari website.",
    "",
    `Nomor pesanan: ${order.id}`,
    "SIMULASI WEBSITE — harga dan spesifikasi perlu diperiksa pengelola, belum ada pembayaran atau persetujuan produksi.",
    "",
    ...order.items.flatMap((item, index) => {
      const c = item.quote.configuration;
      const details = [
        `${index + 1}. ${names[c.productId] || c.productId} — ${item.quantity} unit`,
        `Ukuran L × T × D: ${c.dimensionsMm.width / 10} × ${c.dimensionsMm.height / 10} × ${c.dimensionsMm.depth / 10} cm`,
        `Warna: ${c.colorId}; bahan: ${labels[c.materialId] || c.materialId}`,
      ];
      if (c.kind === "storage")
        details.push(
          `Kolom: ${c.sections}; pola: ${c.pattern}; alas: ${labels[c.base]}; panel belakang: ${c.backPanel ? "Ya" : "Tidak"}`,
          `Kompartemen: ${c.compartments.map((v) => labels[v]).join(", ") || "Tidak ada"}`,
        );
      if (c.kind === "sofa")
        details.push(
          `Modul: ${c.modules.map((m) => `${m.id} (${m.x},${m.y})`).join(", ")}; sandaran tangan: ${labels[c.armrest]}`,
          `Aksesori: ${c.accessories.join(", ") || "Tidak ada"}`,
        );
      if (c.kind === "gift")
        details.push(`Nominal kartu hadiah simulasi: ${money(c.giftAmount)}`);
      return [
        ...details,
        `Estimasi per unit: ${money(item.quote.total)}`,
        `Jumlah harga: ${money(item.quantity * item.quote.total)}`,
        "",
      ];
    }),
    `Subtotal: ${money(order.subtotal)}`,
    `Pengiriman demo: ${money(order.shipping)}`,
    `Perakitan demo: ${money(order.assembly)}`,
    `Diskon demo: ${money(order.discount || 0)}`,
    `Saldo hadiah demo: ${money(order.giftCredit || 0)}`,
    `Total estimasi: ${money(order.total)}`,
    "",
    `Nama penerima: ${order.contact.name}`,
    `Alamat: ${order.contact.address}, ${order.contact.city}, ${order.contact.postcode}`,
    ...(order.contact.notes ? [`Catatan: ${order.contact.notes}`] : []),
    "",
    "Mohon konfirmasi ketersediaan, spesifikasi, harga akhir, serta waktu pengerjaan. Terima kasih.",
  ];
  return `https://wa.me/${orderWhatsAppNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
}
