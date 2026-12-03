"use client";
import { useState } from "react";
export default function CartQuantity({ value, onChange }: { value: number; onChange: (value: number) => Promise<void> }) {
  const [pending, setPending] = useState(false);
  const update = async (next: number) => {
    if (pending || next < 1 || next > 10) return;
    setPending(true);
    try { await onChange(next); } finally { setPending(false); }
  };
  return <div className="cart-quantity" aria-label="Jumlah produk" aria-busy={pending}>
    <button type="button" aria-label="Kurangi jumlah" disabled={pending || value <= 1} onClick={() => update(value - 1)}>−</button>
    <output aria-live="polite">{value}</output>
    <button type="button" aria-label="Tambah jumlah" disabled={pending || value >= 10} onClick={() => update(value + 1)}>+</button>
  </div>;
}
