import { z } from "zod";

const text = z.string().trim().min(1).max(1000);
const number = z.number().finite().min(0).max(1_000_000_000);
const positive = number.positive();
export const specificationSchema = z.object({
  model: text,
  widthCm: positive.max(500).nullable(),
  heightCm: positive.max(400).nullable(),
  depthCm: positive.max(150).nullable(),
  material: z.string().trim().max(1000),
  color: z.string().trim().max(1000),
  finishing: z.string().trim().max(1000),
  accessories: z.string().trim().max(1000),
  notes: z.string().trim().max(2000),
});
export type Specification = z.infer<typeof specificationSchema>;
const provenance = z.object({
  source: text,
  date: z.iso.date(),
  simulated: z.boolean(),
});
export const costingSchema = z.object({
  materials: z
    .array(
      z
        .object({
          name: text,
          quantity: positive,
          unit: z.enum([
            "m³",
            "lembar",
            "paket",
            "buah",
            "liter",
            "kg",
            "meter",
          ]),
          priceUnit: z.enum([
            "m³",
            "lembar",
            "paket",
            "buah",
            "liter",
            "kg",
            "meter",
          ]),
          unitPrice: number.int(),
          ...provenance.shape,
        })
        .refine(
          (m) => m.unit === m.priceUnit,
          "Satuan kuantitas dan harga harus sama.",
        ),
    )
    .min(1)
    .max(50),
  labor: z.object({
    hours: positive.max(100000),
    hourlyRate: number.int(),
    ...provenance.shape,
  }),
  overhead: z.object({
    budget: number.int(),
    plannedHours: positive.max(1000000),
    period: text,
    ...provenance.shape,
  }),
  markupPercent: number.max(100),
});
export type CostInput = z.infer<typeof costingSchema>;
export function calculateJobCost(value: unknown) {
  const input = costingSchema.parse(value);
  // Rupiah rounded per material line and per labor/overhead component; rate stays unrounded.
  const materialLines = input.materials.map((m) =>
    Math.round(m.quantity * m.unitPrice),
  );
  const materials = materialLines.reduce((a, b) => a + b, 0);
  const labor = Math.round(input.labor.hours * input.labor.hourlyRate);
  const overheadRate = input.overhead.budget / input.overhead.plannedHours;
  const overhead = Math.round(overheadRate * input.labor.hours);
  const production = materials + labor + overhead;
  const markup = Math.round((production * input.markupPercent) / 100);
  const offer = production + markup;
  if (!Number.isSafeInteger(offer))
    throw new Error("Total biaya melampaui batas perhitungan.");
  return {
    materialLines,
    materials,
    labor,
    overheadRate,
    overhead,
    production,
    markup,
    offer,
  };
}
export const sampleCost: CostInput = {
  materials: [
    {
      name: "Kayu",
      quantity: 0.15,
      unit: "m³",
      priceUnit: "m³",
      unitPrice: 12000000,
    },
    {
      name: "Papan lapis",
      quantity: 2,
      unit: "lembar",
      priceUnit: "lembar",
      unitPrice: 200000,
    },
    {
      name: "Finishing (bahan langsung)",
      quantity: 1,
      unit: "paket",
      priceUnit: "paket",
      unitPrice: 250000,
    },
    {
      name: "Aksesori (bahan langsung)",
      quantity: 1,
      unit: "paket",
      priceUnit: "paket",
      unitPrice: 250000,
    },
  ].map((m) => ({
    ...m,
    source: "Asumsi draf skripsi; belum terikat desain",
    date: "2026-10-15",
    simulated: true,
  })) as CostInput["materials"],
  labor: {
    hours: 32,
    hourlyRate: 20000,
    source: "Asumsi draf skripsi",
    date: "2026-10-15",
    simulated: true,
  },
  overhead: {
    budget: 1600000,
    plannedHours: 320,
    period: "Periode simulasi yang sama",
    source: "Asumsi draf skripsi",
    date: "2026-10-15",
    simulated: true,
  },
  markupPercent: 25,
};
export const emptySpecification: Specification = {
  model: "Lemari dua pintu",
  widthCm: 160,
  heightCm: 200,
  depthCm: 50,
  material: "Kayu dan papan lapis (usulan)",
  color: "Natural",
  finishing: "Melamin (usulan)",
  accessories: "Gagang, engsel, dan rel gantungan",
  notes: "",
};
