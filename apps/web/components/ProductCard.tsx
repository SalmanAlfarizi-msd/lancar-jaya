"use client";
import Link from "next/link";
import { useState } from "react";
import { Product, colors, money, Color } from "../../../packages/domain";
import ProductVisual from "./ProductVisual";
const photos: Record<string, string> = {
  senada: "/images/senada-concept.webp",
  sela: "/images/sela-concept.webp",
  temu: "/images/temu-concept.webp",
};
export default function ProductCard({
  product: p,
  saved,
  onWish,
}: {
  product: Product;
  saved: boolean;
  onWish: () => Promise<void>;
}) {
  const photo = p.realPhoto || photos[p.id];
  const [pending, setPending] = useState(false);
  const [chosen, setChosen] = useState<Color>(p.colorId);
  const [diagram, setDiagram] = useState(false);
  const configurable = p.kind === "storage" || p.kind === "sofa";
  const href =
    "/produk/" + p.id + (chosen !== p.colorId ? "?color=" + chosen : "");
  return (
    <article className="product-card photo-card">
      <div
        className={
          "product-art " + (photo ? "has-photo" : "has-diagram")
        }
      >
        <Link href={href} aria-label={"Rancang " + p.name}>
          {photo && !diagram ? (
            <img
              src={photo}
              width="1254"
              height="1254"
              alt={"Ilustrasi konsep " + p.name + " — " + p.colorId}
              loading="lazy"
            />
          ) : (
            <ProductVisual product={{ ...p, colorId: chosen }} />
          )}
          <span className="card-explore">Buat jadi milik Anda</span>
        </Link>
        {p.tag && <span className="tag">{p.tag}</span>}
        <button
          className={"heart icon " + (saved ? "selected" : "")}
          disabled={pending}
          aria-label={"Favorit " + p.name}
          aria-pressed={saved}
          onClick={async () => {
            setPending(true);
            try {
              await onWish();
            } finally {
              setPending(false);
            }
          }}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill={saved ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
          </svg>
        </button>
        <small className="card-visual-label">
          {photo && !diagram ? (p.realPhoto ? "Foto produk" : "Visual konsep AI") : "Diagram rancangan"}
        </small>
      </div>
      {configurable && (
        <div className="card-options">
          <div
            className="card-swatches"
            role="group"
            aria-label={"Warna " + p.name}
          >
            {Object.entries(colors)
              .slice(0, 4)
              .map(([id, color]) => (
                <button
                  key={id}
                  style={{ background: color }}
                  aria-label={`${p.name} warna ${id}`}
                  aria-pressed={chosen === id}
                  onClick={() => {
                    setChosen(id as Color);
                    setDiagram(true);
                  }}
                />
              ))}
            <Link href={href} aria-label={"Semua warna " + p.name}>
              +2
            </Link>
          </div>
          {photo && (
            <button
              className="card-view-toggle"
              onClick={() => setDiagram((v) => !v)}
              aria-label={`${diagram ? "Foto" : "Diagram"} ${p.name}`}
            >
              {diagram ? "Foto" : "Detail"}
            </button>
          )}
        </div>
      )}
      <div className="product-info">
        <p className="commerce-product-status">{p.saleMode === "ready" ? `Siap jual · stok ${p.stock || 0}` : "Dibuat sesuai pesanan · perlu penawaran"}</p>
        {p.verified && <p>Harga standar terkonfirmasi: {money(p.confirmedPrice || 0)} · {p.materialInfo}</p>}
        <div>
          <span className="eyebrow">
            {p.category} · {p.line}
          </span>
          <h3>
            <Link href={href}>{p.name}</Link>
          </h3>
          <p>
            {p.kind === "gift"
              ? "Hadiah digital"
              : p.kind === "sample"
                ? "Kenali pilihan material"
                : `${p.width / 10} × ${p.height / 10} × ${p.depth / 10} cm`}
          </p>
        </div>
        <span
          className="color-dot"
          style={{ background: colors[chosen] }}
          title={chosen}
        />
      </div>
      <div className="card-price-row">
        <p className="price">
          {p.saleMode === "ready" ? "" : "Mulai "}{money(p.price)} <span>{p.verified ? "Harga ukuran standar" : "Harga demo"}</span>
        </p>
        <Link
          href={href}
          className="button outline card-personalize"
          aria-label={"Personalisasi " + p.name}
        >
          Sesuaikan
        </Link>
      </div>
    </article>
  );
}
