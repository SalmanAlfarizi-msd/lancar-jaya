"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export default function ProductMenu({ active }: { active: boolean }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && root.current?.contains(document.activeElement)) {
        setOpen(false); trigger.current?.focus();
      } else if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, []);
  return <div className="product-menu" ref={root}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false); }}>
    <button ref={trigger} aria-expanded={open} aria-controls="product-dropdown" aria-current={active ? "page" : undefined}
      onClick={() => setOpen(!open)}
      onKeyDown={event => { if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); requestAnimationFrame(() => root.current?.querySelector<HTMLAnchorElement>(".product-dropdown a")?.focus()); } }}>Produk</button>
    {open && <div className="product-dropdown" id="product-dropdown">
      <p>KATEGORI FURNITUR</p>
      <Link href="/katalog" onClick={() => setOpen(false)}>Semua produk</Link>
      {["Rak buku", "Sideboard", "Lemari", "Sofa", "Kabinet TV"].map(category => <Link key={category} href={"/katalog?category=" + encodeURIComponent(category)} onClick={() => setOpen(false)}>{category}</Link>)}
      <Link className="product-dropdown-custom" href="/custom-order" onClick={() => setOpen(false)}>Pesan sesuai ukuran</Link>
    </div>}
  </div>;
}
