import { z } from "zod";
export const colors = {
  terakota: "#a54432",
  zaitun: "#747b4b",
  krem: "#d9cfb9",
  arang: "#3d4140",
  biru: "#728c9b",
  kayu: "#b58352",
};
export type Color = keyof typeof colors;
export const configSchema = z
  .object({
    schemaVersion: z.literal(1),
    ruleSetVersion: z.literal("demo-1"),
    kind: z.enum(["storage", "sofa", "sample", "gift"]),
    productId: z.string().min(1),
    dimensionsMm: z.object({
      width: z.number().int().min(400).max(3200).multipleOf(10),
      height: z.number().int().min(400).max(2200).multipleOf(10),
      depth: z.union([
        z.literal(240),
        z.literal(320),
        z.literal(400),
        z.literal(500),
        z.literal(800),
        z.literal(1000),
      ]),
    }),
    sections: z.number().int().min(1).max(8),
    pattern: z.enum(["grid", "frame"]),
    colorId: z.enum(["terakota", "zaitun", "krem", "arang", "biru", "kayu"]),
    materialId: z.enum(["plywood", "veneer", "boucle", "chenille", "paper"]),
    base: z.enum(["feet", "legs"]),
    backPanel: z.boolean(),
    compartments: z.array(z.enum(["open", "door", "drawer"])).max(32),
    modules: z
      .array(
        z.object({
          id: z.string(),
          x: z.number().int().min(0).max(3),
          y: z.number().int().min(0).max(3),
        }),
      )
      .max(6),
    armrest: z.enum(["none", "left", "right", "both"]),
    accessories: z.array(z.enum(["ottoman", "cushion"])).max(2),
    giftAmount: z.number().int().min(100000).max(5000000),
  })
  .strict();
export type Configuration = z.infer<typeof configSchema>;
export type Product = {
  realPhoto?: string;
  saleMode?: "custom" | "ready";
  stock?: number;
  confirmedPrice?: number;
  materialInfo?: string;
  leadTime?: string;
  verified?: boolean;
  id: string;
  slug: string;
  name: string;
  line: string;
  category: string;
  kind: Configuration["kind"];
  colorId: Color;
  materialId: Configuration["materialId"];
  width: number;
  height: number;
  depth: number;
  sections: number;
  price: number;
  tag: string;
  description: string;
  active: boolean;
};
export function storageRows(c: Configuration) {
  return c.pattern === "frame"
    ? 2
    : Math.max(2, Math.round(c.dimensionsMm.height / 450));
}
export function defaultConfig(p: Product): Configuration {
  return {
    schemaVersion: 1,
    ruleSetVersion: "demo-1",
    kind: p.kind,
    productId: p.id,
    dimensionsMm: {
      width: p.width,
      height: p.height,
      depth: p.depth as Configuration["dimensionsMm"]["depth"],
    },
    sections: p.sections,
    pattern: "grid",
    colorId: p.colorId,
    materialId: p.materialId,
    base: "feet",
    backPanel: true,
    compartments: Array(p.sections).fill("open"),
    modules:
      p.kind === "sofa"
        ? [
            { id: "m1", x: 0, y: 0 },
            { id: "m2", x: 1, y: 0 },
          ]
        : [],
    armrest: "both",
    accessories: [],
    giftAmount: 500000,
  };
}
export function validateConfig(input: unknown): Configuration {
  const c = configSchema.parse(input);
  if (c.kind === "storage") {
    if (
      c.dimensionsMm.depth > 500 ||
      !["plywood", "veneer"].includes(c.materialId)
    )
      throw new Error("Material atau kedalaman tidak sesuai rak.");
    const span = c.dimensionsMm.width / c.sections;
    if (span < 200 || span > 800)
      throw new Error(
        "Lebar setiap kompartemen harus 20–80 cm. Sesuaikan jumlah kolom.",
      );
    if (c.compartments.length !== c.sections)
      throw new Error("Jumlah kompartemen harus sama dengan kolom.");
    if (c.compartments.includes("drawer") && c.dimensionsMm.depth < 320)
      throw new Error("Laci membutuhkan kedalaman minimal 32 cm.");
  }
  if (c.kind === "sofa") {
    if (
      !["boucle", "chenille"].includes(c.materialId) ||
      c.modules.length < 1 ||
      c.dimensionsMm.depth < 800
    )
      throw new Error("Konfigurasi sofa tidak valid.");
    const occupied = new Set(c.modules.map((m) => `${m.x},${m.y}`));
    if (
      occupied.size !== c.modules.length ||
      new Set(c.modules.map((m) => m.id)).size !== c.modules.length
    )
      throw new Error("Modul bertumpuk atau ID ganda.");
    const visited = new Set<string>();
    const stack = [c.modules[0]];
    while (stack.length) {
      const m = stack.pop()!;
      const k = `${m.x},${m.y}`;
      if (visited.has(k)) continue;
      visited.add(k);
      stack.push(
        ...c.modules.filter(
          (n) =>
            Math.abs(n.x - m.x) + Math.abs(n.y - m.y) === 1 &&
            !visited.has(`${n.x},${n.y}`),
        ),
      );
    }
    if (visited.size !== c.modules.length)
      throw new Error("Semua modul sofa harus tersambung.");
    const width = (Math.max(...c.modules.map((m) => m.x)) + 1) * 800;
    if (c.dimensionsMm.width !== width)
      throw new Error("Lebar sofa harus mengikuti footprint modul.");
  }
  return c;
}
export function calculatePrice(c: Configuration) {
  let material = 0,
    labor = 0,
    hardware = 0,
    packaging = 0;
  if (c.kind === "gift")
    return {
      material: 0,
      labor: 0,
      hardware: 0,
      packaging: 0,
      margin: 0,
      total: c.giftAmount,
      currency: "IDR",
      version: "demo-price-1",
    };
  if (c.kind === "sample")
    return {
      material: 25000,
      labor: 0,
      hardware: 0,
      packaging: 10000,
      margin: 0,
      total: 35000,
      currency: "IDR",
      version: "demo-price-1",
    };
  if (c.kind === "storage") {
    const d = c.dimensionsMm;
    const area =
      (d.width * d.depth * (storageRows(c) + 1) +
        d.height * d.depth * (c.sections + 1) +
        (c.backPanel ? d.width * d.height : 0)) /
      1000000;
    material = Math.ceil(
      area * 230000 * (c.materialId === "veneer" ? 1.4 : 1) * 1.12,
    );
    labor = 240000 + c.sections * 55000;
    hardware =
      c.compartments.reduce(
        (s, v) => s + (v === "drawer" ? 180000 : v === "door" ? 100000 : 20000),
        0,
      ) + (c.base === "legs" ? 150000 : 50000);
    packaging = 120000;
  } else {
    material =
      c.modules.length * (c.materialId === "boucle" ? 1250000 : 1050000);
    labor = c.modules.length * 400000;
    hardware = c.modules.length * 150000 + c.accessories.length * 200000;
    packaging = 250000;
  }
  const cost = material + labor + hardware + packaging,
    margin = Math.ceil(cost * 0.3);
  return {
    material,
    labor,
    hardware,
    packaging,
    margin,
    total: Math.ceil((cost + margin) / 1000) * 1000,
    currency: "IDR",
    version: "demo-price-1",
  };
}
export const money = (v: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(v);
