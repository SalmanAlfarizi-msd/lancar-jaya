"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import HomeLink from "./HomeLink";
import { Product, money } from "../../../packages/domain";
import ProductVisual from "./ProductVisual";
const photos: Record<string, string> = {
  senada: "/images/senada-concept.webp",
  sela: "/images/sela-concept.webp",
  temu: "/images/temu-concept.webp",
};
const groups = [
  {
    title: "Penyimpanan",
    links: [
      ["Sideboard", "/katalog?category=Sideboard"],
      ["Rak buku", "/katalog?category=Rak%20buku"],
      ["Kabinet TV", "/katalog?category=Kabinet%20TV"],
      ["Rancang rak sendiri", "/produk/senada"],
      ["Semua koleksi", "/katalog"],
    ],
  },
  {
    title: "Lemari",
    links: [
      ["Lemari pakaian", "/katalog?category=Lemari"],
      ["Ajukan lemari kustom", "/custom-order"],
      ["Pantau pesanan kustom", "/pesanan-custom"],
      ["Rancang Lemari Teduh", "/produk/teduh"],
    ],
  },
  {
    title: "Sofa",
    links: [
      ["Sofa Temu", "/produk/temu"],
      ["Sofa Lega", "/produk/lega"],
      ["Buat sofa Anda", "/produk/temu"],
      ["Semua sofa", "/katalog?category=Sofa"],
    ],
  },
];
export default function ExploreOverlay({
  mode,
  onMode,
  onClose,
  query,
  onQuery,
  state,
  suggestions,
  products,
  cartCount,
  wishCount,
}: {
  mode: "menu" | "search";
  onMode: (mode: "menu" | "search") => void;
  onClose: () => void;
  query: string;
  onQuery: (q: string) => void;
  state: string;
  suggestions: Product[];
  products: Product[];
  cartCount: number;
  wishCount: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const closing = useRef(false);
  const surfaceAnimation = useRef<Animation | null>(null);
  const resumable = useRef(false);
  const hoverClose = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelHoverClose = () => {
    if (hoverClose.current) clearTimeout(hoverClose.current);
    hoverClose.current = null;
  };
  const [level, setLevel] = useState(false);
  useLayoutEffect(() => {
    const el = dialog.current!;
    const trigger = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    el.showModal();
    const shell = document.getElementById("storefront-shell");
    if (shell) {
      shell.inert = true;
      shell.setAttribute("aria-hidden", "true");
    }
    document.body.style.overflow = "hidden";
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    if (!preference.matches) {
      const motion = el.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 520,
        easing: "cubic-bezier(.4,0,.2,1)",
        fill: "both",
      });
      surfaceAnimation.current = motion;
      motion.onfinish = () => {
        if (closing.current) onClose();
      };
    }
    const reduceMotion = () => {
      if (preference.matches) surfaceAnimation.current?.finish();
    };
    preference.addEventListener("change", reduceMotion);
    return () => {
      cancelHoverClose();
      preference.removeEventListener("change", reduceMotion);
      surfaceAnimation.current?.cancel();
      surfaceAnimation.current = null;
      el.close();
      if (shell) {
        shell.inert = false;
        shell.removeAttribute("aria-hidden");
      }
      document.body.style.overflow = overflow;
      trigger?.focus();
    };
  }, []);
  useEffect(() => {
    if (mode === "search") input.current?.focus();
  }, [mode]);
  const startClose = (canResume: boolean) => {
    cancelHoverClose();
    if (closing.current) return;
    closing.current = true;
    resumable.current = canResume;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onClose();
      return;
    }
    const motion = surfaceAnimation.current;
    if (!motion) {
      onClose();
      return;
    }
    // Reverse the existing timeline: interruption never resets visual progress.
    motion.playbackRate = -1;
    motion.play();
  };
  const close = () => startClose(false);
  const resume = () => {
    cancelHoverClose();
    if (!closing.current || !resumable.current) return;
    closing.current = false;
    resumable.current = false;
    const motion = surfaceAnimation.current;
    if (motion) {
      motion.playbackRate = 1;
      motion.play();
    }
  };
  const scheduleHoverClose = () => {
    if (hoverClose.current || closing.current) return;
    hoverClose.current = setTimeout(() => startClose(true), 180);
  };
  const changeMode = (next: "menu" | "search") => {
    resume();
    if (!closing.current) {
      setLevel(false);
      onMode(next);
    }
  };
  const recommended = [...products]
    .sort((a, b) => Number(!!photos[b.id]) - Number(!!photos[a.id]))
    .filter((p) => p.kind === "storage" || p.kind === "sofa")
    .slice(0, 6);
  const results = query.trim() ? suggestions : recommended;
  return (
    <dialog
      ref={dialog}
      className="explore-overlay"
      aria-modal="true"
      aria-label={
        mode === "search" ? "Apa yang Anda cari?" : "Jelajahi Lancar Jaya"
      }
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="explore-header">
        <HomeLink className="brand" onNavigate={onClose}>
          lancar jaya
        </HomeLink>
        <nav aria-label="Navigasi panel" className="explore-navigation">
          <button
            className={mode === "menu" ? "is-active" : ""}
            onPointerMove={(e) => {
              if (e.pointerType === "mouse") resume();
            }}
            onClick={() => changeMode("menu")}
          >
            Produk
          </button>
          <Link
            href="/inspirasi"
            onPointerMove={(e) => {
              if (e.pointerType === "mouse" && mode === "menu")
                scheduleHoverClose();
            }}
            onPointerLeave={cancelHoverClose}
            onClick={onClose}
          >
            Ide Ruangan
          </Link>
          <Link
            href="/showroom"
            onPointerMove={(e) => {
              if (e.pointerType === "mouse" && mode === "menu")
                scheduleHoverClose();
            }}
            onPointerLeave={cancelHoverClose}
            onClick={onClose}
          >
            Lokasi Usaha
          </Link>
          <Link
            href="/custom-order"
            onPointerMove={(e) => {
              if (e.pointerType === "mouse" && mode === "menu")
                scheduleHoverClose();
            }}
            onPointerLeave={cancelHoverClose}
            onClick={onClose}
          >
            Pesan Kustom
          </Link>
        </nav>
        <div className="explore-actions">
          <button
            className={mode === "search" ? "is-active" : ""}
            aria-label="Buka pencarian"
            onClick={() => changeMode("search")}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="10" cy="10" r="7" />
              <path d="m15 15 6 6" />
            </svg>
          </button>
          <Link href="/akun" aria-label="Akun" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="7" r="4" />
              <path d="M4 22v-3a8 8 0 0 1 16 0v3Z" />
            </svg>
          </Link>
          <Link
            href="/wishlist"
            aria-label={`Favorit ${wishCount}`}
            onClick={onClose}
          >
            ♡
          </Link>
          <Link
            href="/keranjang"
            aria-label={`Keranjang ${cartCount}`}
            onClick={onClose}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 7h14l2 15H3L5 7ZM8 8V5a4 4 0 0 1 8 0v3" />
            </svg>
          </Link>
          <button aria-label="Tutup" onClick={close}>
            ×
          </button>
        </div>
      </div>
      <div
        className="explore-content"
        key={mode}
        onPointerMove={(e) => {
          if (e.pointerType === "mouse") resume();
        }}
      >
        {mode === "menu" ? (
          <>
            <div className="explore-mobile-links">
              {level ? (
                <>
                  <button className="text-link" onClick={() => setLevel(false)}>
                    ← Kembali
                  </button>
                  {[
                    "Rak buku",
                    "Sideboard",
                    "Lemari",
                    "Sofa",
                    "Kabinet TV",
                  ].map((c) => (
                    <Link
                      key={c}
                      href={"/katalog?category=" + encodeURIComponent(c)}
                      onClick={onClose}
                    >
                      {c}
                    </Link>
                  ))}
                </>
              ) : (
                <>
                  <button onClick={() => setLevel(true)}>Produk</button>
                  <Link href="/inspirasi" onClick={onClose}>
                    Ide Ruangan
                  </Link>
                  <Link href="/custom-order" onClick={onClose}>
                    Pesan Kustom
                  </Link>
                  <Link href="/showroom" onClick={onClose}>
                    Lokasi Usaha
                  </Link>
                </>
              )}
            </div>
            <div className="explore-intro">
              <div>
                <span className="eyebrow">KOLEKSI LANCAR JAYA</span>
                <p>Temukan tempat untuk setiap cerita.</p>
              </div>
              <Link href="/katalog" onClick={onClose}>
                Jelajahi semua koleksi
              </Link>
            </div>
            <div className="explore-mega">
              <div className="explore-primary">
                <Link href="/katalog" onClick={onClose}>
                  Semua produk
                </Link>
                <Link
                  className="explore-design-link"
                  href="/produk/senada"
                  onClick={onClose}
                >
                  Buat desain Anda
                </Link>
                <div className="explore-service-links">
                  <span className="explore-link-label">LEBIH DEKAT</span>
                  {[
                    ["Sampel material", "/produk/sampel"],
                    ["Kartu hadiah", "/produk/hadiah"],
                    ["Tentang kami", "/tentang"],
                    ["Bantuan", "/bantuan"],
                    ["Status pesanan", "/akun"],
                  ].map(([label, href]) => (
                    <Link key={href} href={href} onClick={onClose}>
                      {label}
                    </Link>
                  ))}
                </div>
              </div>
              {groups.map((g) => (
                <div className="explore-group" key={g.title}>
                  <h2>{g.title}</h2>
                  {g.links.map(([label, href]) => (
                    <Link key={label} href={href} onClick={onClose}>
                      {label}
                    </Link>
                  ))}
                  {g.title === "Lemari" && (
                    <>
                      <h2 className="explore-subtitle">Material</h2>
                      <Link href="/produk/sampel" onClick={onClose}>
                        Kenali warna & finishing
                      </Link>
                      <Link href="/keberlanjutan" onClick={onClose}>
                        Material & perawatan
                      </Link>
                    </>
                  )}
                </div>
              ))}
              <Link
                className="explore-promo"
                href="/produk/sela"
                onClick={onClose}
              >
                <img
                  src="/images/sela-concept.webp"
                  alt="Konsep Sideboard Sela"
                />
                <div>
                  <span>KENALI SELA</span>
                  <h2>
                    Ruang rapi.
                    <br />
                    Penuh karakter.
                  </h2>
                </div>
                <strong>Rancang milik Anda</strong>
                <small>Visual konsep AI</small>
              </Link>
            </div>
          </>
        ) : (
          <>
            <form
              className="explore-search-form"
              action="/katalog"
              onSubmit={(e) => {
                if (!query.trim()) e.preventDefault();
              }}
            >
              <label className="sr-only" htmlFor="explore-query">
                Cari produk
              </label>
              <div className="explore-input-wrap">
                <input
                  ref={input}
                  id="explore-query"
                  name="q"
                  value={query}
                  onChange={(e) => onQuery(e.target.value)}
                  placeholder="Cari furniture, warna, atau material"
                  autoComplete="off"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Hapus pencarian"
                    onClick={() => {
                      onQuery("");
                      input.current?.focus();
                    }}
                  >
                    ×
                  </button>
                )}
              </div>
              <button className="button" disabled={!query.trim()}>
                Cari
              </button>
            </form>
            <section className="explore-recommended">
              <h2>Rekomendasi</h2>
              <div>
                {["Rak buku", "Sofa", "Sideboard", "Lemari", "Kabinet TV"].map(
                  (c) => (
                    <Link
                      key={c}
                      href={"/katalog?category=" + encodeURIComponent(c)}
                      onClick={onClose}
                    >
                      {c}
                    </Link>
                  ),
                )}
              </div>
            </section>
            <section className="explore-products">
              <h2>{query.trim() ? "Hasil pencarian" : "Mungkin Anda suka"}</h2>
              <p className="explore-status" aria-live="polite">
                {(
                  {
                    typing: "Mengetik…",
                    loading: "Mencari…",
                    empty: "Tidak ada hasil. Coba kata lain.",
                    error: "Pencarian gagal. Periksa koneksi.",
                  } as Record<string, string>
                )[state] || ""}
              </p>
              <div className="explore-product-grid">
                {results.map((p) => (
                  <Link key={p.id} href={"/produk/" + p.id} onClick={onClose}>
                    <div className="explore-product-image">
                      {photos[p.id] ? (
                        <img src={photos[p.id]} alt={`Konsep ${p.name}`} />
                      ) : (
                        <ProductVisual product={p} />
                      )}
                    </div>
                    <span>{p.line}</span>
                    <h3>{p.name}</h3>
                    <small>{money(p.price)} · harga demo</small>
                    <p>Sesuaikan ukuran & warna</p>
                  </Link>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </dialog>
  );
}
