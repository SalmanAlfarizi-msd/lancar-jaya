"use client";
import { useEffect, useRef, useState, useCallback, FormEvent } from "react";
import Link from "next/link";
import HomeLink from "./HomeLink";
import ThemeToggle from "./ThemeToggle";
import CartQuantity from "./CartQuantity";
import ProductMenu from "./ProductMenu";
import dynamic from "next/dynamic";
const Scene3D = dynamic(() => import("./Scene3D"), {
  ssr: false,
  loading: () => <p>Menyiapkan 3D…</p>,
});
import { useRouter, useSearchParams } from "next/navigation";
import {
  Product,
  Configuration,
  colors,
  defaultConfig,
  money,
} from "../../../packages/domain";
import ProductVisual from "./ProductVisual";
import StudioHome from "./StudioHome";
import ProductCard from "./ProductCard";
import ProductRail from "./ProductRail";
import ExploreOverlay from "./ExploreOverlay";
import CatalogSort from "./CatalogSort";
import VisitorPages from "./VisitorPages";
import AccountAccess from "./AccountAccess";
import AccountMenu from "./AccountMenu";
import { BusinessAdmin, AccountSettings, Fulfillment, BusinessInfo } from "./Commerce";
import { orderWhatsAppUrl } from "../../../packages/domain/whatsapp";
import CustomOrders, { CustomRequest } from "./CustomOrders";
type Any = Record<string, any>;
import { api, ensureSession } from "./store-api";
function Icon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    search: (
      <>
        <circle cx="10" cy="10" r="6.5" />
        <path d="m15 15 6 6" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 22v-3a8 8 0 0 1 16 0v3" />
      </>
    ),
    heart: (
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
    ),
    bag: (
      <>
        <path d="M5 7h14l2 15H3L5 7Z" />
        <path d="M8 8V5a4 4 0 0 1 8 0v3" />
      </>
    ),
    menu: <path d="M3 7h18M3 12h18M3 17h18" />,
    close: <path d="m5 5 14 14M19 5 5 19" />,
  };
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      {paths[name] || <path d="M4 12h16m-6-6 6 6-6 6" />}
    </svg>
  );
}
function Modal({
  title,
  children,
  onClose,
  className,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement as HTMLElement;
    dialog?.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = old;
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      className={className}
      ref={ref}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-label={title}
    >
      <div className="modal-head">
        <h2>{title}</h2>
        <button className="icon" aria-label="Tutup" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p className="notice" role="status">
      {children}
    </p>
  );
}
export default function Store({
  path,
  initialProducts,
  initialData,
  apiError,
}: {
  path: string[];
  initialProducts: Product[];
  initialData: Any | null;
  apiError: boolean;
}) {
  const router = useRouter(),
    params = useSearchParams();
  const route = path[0] || "home";
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      headerRef.current?.classList.toggle("is-scrolled", window.scrollY > 48);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [route]);
  const [products, setProducts] = useState(initialProducts),
    [menu, setMenu] = useState(false),
    [search, setSearch] = useState(false),
    [query, setQuery] = useState(""),
    [suggestions, setSuggestions] = useState<Product[]>([]),
    [searchState, setSearchState] = useState("idle"),
    [cartCount, setCartCount] = useState(0),
    [wishlist, setWishlist] = useState<Any[]>([]),
    [notice, setNotice] = useState(""),
    [data, setData] = useState<any>(initialData),
    [busy, setBusy] = useState(false),
    [filter, setFilter] = useState(false),
    [giftCodes, setGiftCodes] = useState<string[]>([]),
    [total, setTotal] = useState(initialProducts.length),
    [cursor, setCursor] = useState<string | null>(null);
  const notify = (s: string) => setNotice(s);
  async function refresh() {
    try {
      const [cart, w] = await Promise.all([api("cart"), api("wishlist")]);
      setCartCount(cart.items.reduce((s: number, i: Any) => s + i.quantity, 0));
      setWishlist(w);
    } catch (e) {
      notify((e as Error).message);
    }
  }
  useEffect(() => {
    refresh();
  }, []); // Session is initialized once; counts are refreshed after writes.
  useEffect(() => {
    setData(initialData);
    setNotice("");
    const controller = new AbortController();
    let endpoint = "";
    if (route === "katalog") endpoint = "catalog?" + params.toString();
    else if (route === "produk") endpoint = "products/" + path[1];
    else if (
      ["keranjang", "akun", "admin", "wishlist"].includes(route) &&
      !(route === "admin" && ["custom-orders", "usaha"].includes(path[1]))
    )
      endpoint = (
        {
          keranjang: "cart",
          akun: "account",
          admin: "admin",
          wishlist: "wishlist",
        } as Any
      )[route];
    else if (route === "pesanan") endpoint = "orders/" + path[1];
    else if (
      ![
        "home",
        "checkout",
        "bantuan",
        "pro",
        "custom-order",
        "pesanan-custom",
        "cara-pesan",
        "admin",
      ].includes(route)
    )
      endpoint = "pages/" + route;
    if (endpoint) {
      setBusy(true);
      ensureSession()
        .then(() => fetch("/v1/" + endpoint, { signal: controller.signal }))
        .then(async (r) => {
          const d = await r.json();
          if (!r.ok) throw new Error(d.message);
          return d;
        })
        .then((d) => {
          if (route === "katalog") {
            setProducts(d.items);
            setTotal(d.total);
            setCursor(d.nextCursor);
          } else setData(d);
        })
        .catch((e) => {
          if (e.name !== "AbortError") notify(e.message);
        })
        .finally(() => {
          if (!controller.signal.aborted) setBusy(false);
        });
    }
    return () => controller.abort();
  }, [route, path.join("/"), params.toString()]);
  useEffect(() => {
    if (!search) return;
    const controller = new AbortController();
    if (!query.trim()) {
      setSuggestions([]);
      setSearchState("idle");
      return;
    }
    setSearchState("typing");
    const timer = setTimeout(() => {
      setSearchState("loading");
      fetch("/v1/search?q=" + encodeURIComponent(query), {
        signal: controller.signal,
      })
        .then((r) => {
          if (!r.ok) throw new Error();
          return r.json();
        })
        .then((d) => {
          setSuggestions(d.items);
          setSearchState(d.items.length ? "result" : "empty");
        })
        .catch((e) => {
          if (e.name !== "AbortError") setSearchState("error");
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, search]);
  async function toggleWish(p: Product) {
    const existing = wishlist.find((w) => w.productId === p.id);
    try {
      await api(
        existing ? "wishlist/" + existing.id : "wishlist",
        existing ? "DELETE" : "POST",
        existing ? undefined : { productId: p.id },
      );
      await refresh();
      notify(existing ? "Dihapus dari favorit." : "Ditambahkan ke favorit.");
    } catch (e) {
      notify((e as Error).message);
    }
  }
  const updateQuery = (key: string, value: string) => {
    const p = new URLSearchParams(params.toString());
    if (value) p.set(key, value);
    else p.delete(key);
    p.delete("cursor");
    router.push("/katalog?" + p.toString());
  };
  const card = (p: Product) => (
    <ProductCard
      key={p.id}
      product={p}
      saved={wishlist.some((w) => w.productId === p.id)}
      onWish={() => toggleWish(p)}
    />
  );
  return (
    <>
      <a className="skip" href="#main">
        Lewati ke konten
      </a>
      <div id="storefront-shell">
        <header ref={headerRef} className={route === "home" ? "over-hero" : ""}>
          <HomeLink className="brand">
            lancar jaya<span>FURNITURE STUDIO</span>
          </HomeLink>
          <nav className="desktop-nav" aria-label="Navigasi utama">
            <ProductMenu active={route === "katalog" || route === "produk"} />
            <Link
              href="/inspirasi"
              aria-current={route === "inspirasi" ? "page" : undefined}
            >
              Ide Ruangan
            </Link>
            <Link
              href="/showroom"
              aria-current={route === "showroom" ? "page" : undefined}
            >
              Lokasi Usaha
            </Link>
            <Link
              href="/custom-order"
              aria-current={
                ["custom-order", "pesanan-custom", "pro"].includes(route)
                  ? "page"
                  : undefined
              }
            >
              Pesan Kustom
            </Link>
          </nav>
          <div className="header-actions">
            <ThemeToggle />
            <button
              className="icon"
              onClick={() => setSearch(true)}
              aria-label="Cari produk"
            >
              <Icon name="search" />
            </button>
            <AccountMenu />
            <Link
              className="icon"
              href="/wishlist"
              aria-label={"Favorit " + wishlist.length}
            >
              <Icon name="heart" />
              {wishlist.length > 0 && <small>{wishlist.length}</small>}
            </Link>
            <Link
              className="icon"
              href="/keranjang"
              aria-label={"Keranjang " + cartCount}
            >
              <Icon name="bag" />
              {cartCount > 0 && <small>{cartCount}</small>}
            </Link>
            <button
              className="icon mobile-menu"
              aria-label="Buka menu"
              onClick={() => setMenu(true)}
            >
              <Icon name="menu" />
            </button>
          </div>
        </header>
        {notice && (
          <div className="toast" role="status">
            {notice}
            <button
              onClick={() => setNotice("")}
              aria-label="Tutup pemberitahuan"
            >
              ×
            </button>
          </div>
        )}
        <main id="main">
          {apiError && (
            <Notice>
              Backend belum terhubung. Jalankan pnpm dev untuk mengaktifkan
              katalog dan transaksi.
            </Notice>
          )}
          {route === "home" && (
            <>
              <StudioHome products={products} card={card} />
              <Recent products={products} />
            </>
          )}
          {route === "katalog" && (
            <section className="section catalog">
              <p className="breadcrumb">
                <Link href="/">Beranda</Link> / Produk
              </p>
              <span className="eyebrow">DIBUAT UNTUK ANDA</span>
              <h1>{params.get("category") || "Temukan bentuk Anda."}</h1>
              <p>
                Ukuran yang pas. Warna yang Anda suka. Ruang yang lebih
                personal.
              </p>
              <div className="catalog-toolbar">
                <div className="category-pills">
                  {["", "Rak buku", "Sideboard", "Sofa", "Lemari"].map((c) => (
                    <button
                      key={c}
                      className={
                        params.get("category") === c ||
                        (!params.get("category") && !c)
                          ? "button dark active"
                          : "button outline"
                      }
                      aria-pressed={
                        params.get("category") === c ||
                        (!params.get("category") && !c)
                      }
                      onClick={() => updateQuery("category", c)}
                    >
                      {c || "Semua"}
                    </button>
                  ))}
                </div>
                <button
                  className="button outline"
                  onClick={() => setFilter(true)}
                >
                  Filter <span>+</span>
                </button>
                <CatalogSort
                  value={params.get("sort") || "relevance"}
                  onChange={(value) => updateQuery("sort", value)}
                />
              </div>
              <div className="chips">
                {Array.from(params.entries())
                  .filter(([k]) => k !== "sort")
                  .map(([k, v]) => (
                    <button key={k} onClick={() => updateQuery(k, "")}>
                      {v} <span>×</span>
                    </button>
                  ))}
              </div>
              <p className="muted">
                {busy
                  ? "Memuat koleksi…"
                  : `${total} desain untuk dieksplorasi`}
              </p>
              <div className="product-grid">{products.map(card)}</div>
              {!busy && !total && (
                <Notice>
                  Tidak ada produk yang cocok.{" "}
                  <Link href="/katalog">Reset filter</Link>
                </Notice>
              )}
              {cursor && (
                <button
                  className="button outline"
                  onClick={async () => {
                    try {
                      const p = new URLSearchParams(params.toString());
                      p.set("cursor", cursor);
                      const r = await api("catalog?" + p);
                      setProducts((old) => [
                        ...old,
                        ...r.items.filter(
                          (p: Product) => !old.some((o) => o.id === p.id),
                        ),
                      ]);
                      setCursor(r.nextCursor);
                    } catch (e) {
                      notify((e as Error).message);
                    }
                  }}
                >
                  Muat lebih banyak
                </button>
              )}
            </section>
          )}
          {route === "produk" &&
            (data ? (
              <Configurator product={data} notify={notify} onCart={refresh} />
            ) : (
              <section className="section">
                <Notice>
                  {busy ? "Memuat produk…" : "Produk belum tersedia."}
                </Notice>
              </section>
            ))}
          {route === "wishlist" && (
            <section className="section">
              <h1>Ruang untuk favorit.</h1>
              <p>Desain yang ingin Anda lihat lagi.</p>
              <div className="product-grid">
                {initialProducts
                  .filter((p) => wishlist.some((w) => w.productId === p.id))
                  .map(card)}
              </div>
              {!wishlist.length && (
                <Notice>
                  Belum ada favorit.{" "}
                  <Link href="/katalog">Temukan koleksi Anda</Link>
                </Notice>
              )}
            </section>
          )}
          {route === "keranjang" && (
            <section className="section cart-page">
              <p className="eyebrow">SELANGKAH LEBIH DEKAT</p>
              <h1>Keranjang Anda<span>.</span></h1>
              <p className="cart-intro">Pilihan untuk ruang Anda. Periksa detailnya sebelum melanjutkan.</p>
              {data?.items.length ? (
                <div className="cart-layout">
                  <div className="cart-items">
                    <div className="cart-list-heading"><span>PILIHAN ANDA</span><span>{data.items.reduce((sum: number, item: Any) => sum + item.quantity, 0)} produk</span></div>
                    {data.items.map((item: Any) => (
                      <article className="cart-item" key={item.id}>
                        <div className="cart-product-visual"><ProductVisual
                          configuration={item.quote.configuration}
                        /></div>
                        <div className="cart-product-content">
                          <span className="cart-item-label">FURNITUR PILIHAN ANDA</span>
                          <h3>
                            {initialProducts.find(
                              (p) =>
                                p.id === item.quote.configuration.productId,
                            )?.name || item.quote.configuration.productId}
                          </h3>
                          <p>
                            {["width", "height", "depth"]
                              .map(
                                (k) =>
                                  item.quote.configuration.dimensionsMm[k] / 10,
                              )
                              .join(" × ")}{" "}
                            cm · {item.quote.configuration.colorId}
                          </p>
                          <p className="cart-unit-price">{money(item.quote.total)} <small>/ unit</small></p>
                          <div className="cart-item-bottom">
                            <CartQuantity value={item.quantity}
                              onChange={async (quantity) => {
                                try {
                                  await api("cart/items/" + item.id, "PATCH", {
                                    quantity,
                                  });
                                  setData(await api("cart"));
                                  refresh();
                                } catch (e) {
                                  notify((e as Error).message);
                                }
                              }}
                            />
                            <strong>{money(item.quote.total * item.quantity)}</strong>
                          </div>
                          <div className="cart-manage">
                            <span className="cart-manage-label">KELOLA PRODUK INI</span>
                            <div className="cart-manage-buttons">
                            <button
                              className="cart-action cart-action-remove"
                              title="Hapus produk ini dari keranjang"
                              onClick={async () => {
                                await api("cart/items/" + item.id, "DELETE");
                                setData(await api("cart"));
                                refresh();
                              }}
                            >
                              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6m4-6v6" /></svg>
                              <span>Hapus produk</span>
                            </button>
                            <Link
                              className="cart-action cart-action-edit"
                              title="Buka perancang untuk menyesuaikan produk"
                              href={
                                "/produk/" + item.quote.configuration.productId
                              }
                            >
                              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15v5Z" /></svg>
                              <span>Rancang ulang</span>
                            </Link>
                            <button
                              className="cart-action cart-action-save"
                              title="Simpan rancangan ini untuk dilihat kembali"
                              onClick={async () => {
                                try {
                                  await api("designs", "POST", {
                                    name: "Dari keranjang",
                                    configuration: item.quote.configuration,
                                  });
                                  notify("Desain disimpan.");
                                } catch (e) {
                                  notify((e as Error).message);
                                }
                              }}
                            >
                              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4V3Z" /></svg>
                              <span>Simpan desain</span>
                            </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                  <aside className="summary">
                    <span className="cart-summary-label">SELURUH PILIHAN ANDA</span>
                    <h2>Ringkasan pesanan</h2>
                    <div>
                      Subtotal <strong>{money(data.subtotal)}</strong>
                    </div>
                    <p className="cart-cost-note">Pengiriman & perakitan <span>Dihitung saat checkout</span></p>
                    <div className="cart-total"><span>Estimasi total</span><strong>{money(data.subtotal)}</strong></div>
                    <Link href="/checkout" className="button dark">
                      Lanjut ke checkout
                    </Link>
                    <Link href="/katalog" className="cart-continue">Tambah pilihan lain</Link>
                    <p className="cart-disclaimer">Harga demo. Total akhir menyesuaikan pilihan pengiriman dan perakitan pada checkout.</p>
                  </aside>
                </div>
              ) : (
                <Notice>
                  {busy ? (
                    "Memuat…"
                  ) : (
                    <>
                      Keranjang masih kosong.{" "}
                      <Link href="/katalog">Mulai dari koleksi</Link>
                    </>
                  )}
                </Notice>
              )}
            </section>
          )}
          {route === "checkout" && (
            <Checkout notify={notify} onDone={refresh} products={products} />
          )}
          {route === "pesanan" && (
            <section className="section narrow">
              <span className="eyebrow">PESANAN SANDBOX</span>
              <h1>
                {data?.status === "paid"
                  ? "Pembayaran demo diterima."
                  : "Status pesanan Anda."}
              </h1>
              {data && (
                <>
                  <p className="order-id">{data.id}</p>
                  <Fulfillment kind="order" id={data.id} />
                  <Notice>
                    Status: <strong>{data.status}</strong>. Tidak ada uang
                    berpindah atau pesanan produksi nyata.
                  </Notice>
                  <h2>{money(data.total)}</h2>
                  <div className="inline-actions">
                    <a
                      className="button dark"
                      href={orderWhatsAppUrl(
                        data,
                        Object.fromEntries(products.map((p) => [p.id, p.name])),
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Lanjutkan ke WhatsApp
                    </a>
                  </div>
                  <p>
                    Pesanan tersimpan di website. Untuk menyampaikannya kepada
                    pengelola, buka WhatsApp, periksa rincian, lalu tekan Kirim.
                    Website tidak dapat memastikan status pengiriman pesan.
                  </p>
                  {giftCodes.length > 0 && (
                    <Notice>
                      Simpan kode hadiah ini sekarang. Kode hanya ditampilkan
                      sekali; server menyimpan hash saja.
                      {giftCodes.map((code) => (
                        <p className="gift-code" key={code}>
                          {code}
                        </p>
                      ))}
                    </Notice>
                  )}
                  <p>
                    Subtotal {money(data.subtotal)} · Pengiriman{" "}
                    {money(data.shipping)} · Perakitan {money(data.assembly)}
                  </p>
                  {data.status === "pending" && (
                    <div className="payment-options">
                      {[
                        "paid",
                        "failed",
                        "expired",
                        "pending",
                        "cancelled",
                      ].map((status) => (
                        <button
                          className="button outline"
                          key={status}
                          onClick={async () => {
                            try {
                              const result = await api(
                                "sandbox/payment",
                                "POST",
                                { orderId: data.id, status },
                              );
                              setGiftCodes(result.giftCodes || []);
                              setData(await api("orders/" + data.id));
                              notify("Status sandbox diperbarui.");
                            } catch (e) {
                              notify((e as Error).message);
                            }
                          }}
                        >
                          Uji {status}
                        </button>
                      ))}
                    </div>
                  )}
                  <details>
                    <summary>Spesifikasi & riwayat</summary>
                    {data.items.map((x: Any) => (
                      <p key={x.id}>
                        {x.quantity} × {x.quote.configuration.productId} ·{" "}
                        {x.quote.configuration.colorId} · {money(x.quote.total)}
                      </p>
                    ))}
                    {data.history.map((x: Any, index: number) => (
                      <p key={index}>
                        {x.status} — {new Date(x.at).toLocaleString("id-ID")}
                      </p>
                    ))}
                  </details>
                  <button
                    className="button outline"
                    onClick={() => window.print()}
                  >
                    Cetak ringkasan
                  </button>
                  <Link href="/akun" className="text-link">
                    Lihat akun
                  </Link>
                </>
              )}
            </section>
          )}
          {route === "akun" && (
            <section className={`section account-page ${data?.authenticated ? "" : "account-page-entry"}`}>
              <h1>Ruang pribadi Anda.</h1>
              <div className="inline-actions">
                <Link className="button outline" href="/pesanan-custom">
                  Pantau pesanan kustom
                </Link>
              </div>
              {data && !data.authenticated && <AccountAccess />}
              {data?.authenticated && <AccountSettings />}
              {data && (
                <>
                  <div className="section-top">
                    <h2>{data.profile?.name || "Pengunjung"}</h2>
                    <button
                      className="button outline"
                      onClick={async () => {
                        await api("auth/logout", "POST", {});
                        location.assign("/akun");
                      }}
                    >
                      Keluar dari sesi
                    </button>
                  </div>
                  <h2>Desain tersimpan</h2>
                  <div className="product-grid">
                    {data.designs.map((d: Any) => (
                      <article className="product-card" key={d.id}>
                        <ProductVisual configuration={d.configuration} />
                        <h3>{d.name}</h3>
                        <Link
                          className="text-link"
                          href={
                            "/produk/" +
                            d.configuration.productId +
                            "?design=" +
                            d.id
                          }
                        >
                          Buka desain
                        </Link>
                        <button
                          onClick={async () => {
                            const s = await api("shares", "POST", {
                              designId: d.id,
                            });
                            const url =
                              location.origin +
                              "/produk/" +
                              d.configuration.productId +
                              "?share=" +
                              s.id;
                            try {
                              await navigator.clipboard.writeText(url);
                              notify(
                                "Tautan publik disalin; hanya konfigurasi yang dibagikan.",
                              );
                            } catch {
                              notify(url);
                            }
                          }}
                        >
                          Bagikan
                        </button>
                      </article>
                    ))}
                  </div>
                  {!data.designs.length && <p>Belum ada desain tersimpan.</p>}
                  <h2>Pesanan</h2>
                  {data.orders.map((o: Any) => (
                    <p key={o.id}>
                      <Link href={"/pesanan/" + o.id}>
                        {o.id.slice(0, 8)} — {o.status} — {money(o.total)}
                      </Link>
                    </p>
                  ))}
                  <h2>Tiket bantuan</h2>
                  {data.tickets.map((t: Any) => (
                    <p key={t.id}>
                      {t.topic} — {t.status}
                    </p>
                  ))}
                </>
              )}
            </section>
          )}
          {route === "custom-order" && <CustomRequest />}
          {route === "pesanan-custom" && <CustomOrders />}
          {route === "admin" && path[1] === "custom-orders" && (
            <CustomOrders admin />
          )}
          {route === "admin" && path[1] === "usaha" && <BusinessAdmin />}
          {route === "cara-pesan" && (
            <section className="section narrow">
              <span className="eyebrow">PESANAN KUSTOM</span>
              <h1>Setiap detail, disepakati.</h1>
              <p>
                Ajukan spesifikasi lemari. Pengelola memeriksa kebutuhan bahan
                dan pengerjaan, lalu menyusun penawaran. Anda dapat meminta
                revisi atau menyetujui penawaran; setiap versi tetap tersimpan.
              </p>
              <p>
                Alur penelitian menggunakan data simulasi. Persetujuan tidak
                memulai pembayaran atau produksi nyata.
              </p>
              <Link className="button dark" href="/custom-order">
                Ajukan spesifikasi
              </Link>
            </section>
          )}
          {route === "admin" && !["custom-orders", "usaha"].includes(path[1]) && (
            <>
            <div className="section"><Link className="button dark" href="/admin/usaha">Ganti produk & kelola pembayaran, pengiriman, dan usaha</Link></div>
            <Admin
              data={data}
              notify={notify}
              reload={async () => setData(await api("admin"))}
            />
            </>
          )}
          {route === "bantuan" && (
            <section className="section narrow">
              <span className="eyebrow">KAMI SIAP MENDENGAR</span>
              <h1>Mari bicarakan ruang Anda.</h1>
              <p>
                Pesan disimpan sebagai tiket sandbox. Tidak dikirim ke layanan
                eksternal.
              </p>
              <SimpleForm
                endpoint="tickets"
                label="Simpan tiket bantuan"
                fields={[
                  ["name", "Nama", "text"],
                  ["email", "Email demo", "email"],
                  ["topic", "Topik", "select"],
                  ["message", "Ceritakan kebutuhan Anda", "textarea"],
                ]}
                onSuccess={() =>
                  notify("Tiket tersimpan. Lihat status di akun.")
                }
              />
            </section>
          )}
          {route === "pro" && <CustomRequest />}
          {(route === "inspirasi" || route === "showroom") && (
            <VisitorPages page={route} />
          )}
          {![
            "inspirasi",
            "showroom",
            "home",
            "custom-order",
            "pesanan-custom",
            "cara-pesan",
            "katalog",
            "produk",
            "wishlist",
            "keranjang",
            "checkout",
            "pesanan",
            "akun",
            "admin",
            "bantuan",
            "pro",
          ].includes(route) && (
            <section className="section content-page">
              <span className="eyebrow">{data?.eyebrow || "LANCAR JAYA"}</span>
              <h1>
                {data?.title || (busy ? "Memuat…" : "Halaman belum tersedia.")}
              </h1>
              <p>{data?.body}</p>
              {["pengiriman", "ketentuan"].includes(route) && <BusinessInfo />}
              {route === "inspirasi" && (
                <>
                  <img
                    src="/interior-concept.webp"
                    alt="Ilustrasi konsep interior AI"
                    width="1916"
                    height="821"
                  />
                  <Link href="/produk/senada" className="button dark">
                    Rancang rak serupa
                  </Link>
                </>
              )}
              {route === "faq" &&
                [
                  "Bagaimana mengubah ukuran?",
                  "Apakah ini transaksi nyata?",
                  "Kapan pesanan diproduksi?",
                ].map((x, i) => (
                  <details key={x}>
                    <summary>{x}</summary>
                    <p>
                      {
                        [
                          "Buka produk lalu gunakan slider atau input angka. Server memvalidasi aturan demo setiap konfigurasi.",
                          "Tidak. Checkout dan pembayaran saat ini sandbox, tanpa perpindahan dana.",
                          "Situs demo tidak memulai produksi. Spesifikasi dan waktu aktual harus disetujui Lancar Jaya.",
                        ][i]
                      }
                    </p>
                  </details>
                ))}
              <div className="inline-actions">
                <Link href="/katalog" className="text-link">
                  Jelajahi koleksi
                </Link>
                <Link href="/bantuan" className="text-link">
                  Hubungi kami
                </Link>
              </div>
            </section>
          )}
        </main>
        <Newsletter />
        <footer>
          <div className="footer-top">
            <HomeLink className="brand">
              lancar jaya<span>FURNITURE STUDIO</span>
            </HomeLink>
            <p>
              Ruang Anda.
              <br />
              Cara Anda.
            </p>
            <div>
              <h3>Jelajahi</h3>
              {[
                ["Produk", "katalog"],
                ["Ide Ruangan", "inspirasi"],
                ["Material", "keberlanjutan"],
                ["Lokasi Usaha", "showroom"],
              ].map(([t, l]) => (
                <Link key={l} href={"/" + l}>
                  {t}
                </Link>
              ))}
            </div>
            <div>
              <h3>Kami di sini</h3>
              {[
                ["Bantuan", "bantuan"],
                ["FAQ", "faq"],
                ["Pengiriman & retur", "pengiriman"],
                ["Pesanan saya", "akun"],
                ["Pesanan kustom", "pesanan-custom"],
                ["Ajukan lemari kustom", "custom-order"],
              ].map(([t, l]) => (
                <Link key={l} href={"/" + l}>
                  {t}
                </Link>
              ))}
            </div>
            <div>
              <h3>Lancar Jaya</h3>
              {[
                ["Tentang kami", "tentang"],
                ["Pesan Kustom", "custom-order"],
                ["Koleksi khusus", "kolaborasi"],
              ].map(([t, l]) => (
                <Link key={l} href={"/" + l}>
                  {t}
                </Link>
              ))}
            </div>
          </div>
          <HomeLink className="footer-wordmark">
            LANCAR JAYA
          </HomeLink>
          <div className="footer-bottom">
            <span>© 2026 Lancar Jaya · Indonesia / IDR</span>
            <Link href="/privasi">Privasi</Link>
            <Link href="/syarat">Ketentuan</Link>
          </div>
        </footer>
      </div>
      {(menu || search) && (
        <ExploreOverlay
          mode={search ? "search" : "menu"}
          onMode={(mode) => {
            setSearch(mode === "search");
            setMenu(mode === "menu");
          }}
          onClose={() => {
            setSearch(false);
            setMenu(false);
          }}
          query={query}
          onQuery={setQuery}
          state={searchState}
          suggestions={suggestions}
          products={products}
          cartCount={cartCount}
          wishCount={wishlist.length}
        />
      )}
      {filter && (
        <Modal title="Temukan yang pas" onClose={() => setFilter(false)}>
          {[
            [
              "category",
              "Kategori",
              [
                "Rak buku",
                "Sideboard",
                "Lemari",
                "Sofa",
                "Kabinet TV",
                "Sampel",
                "Gift card",
              ],
            ],
            ["color", "Warna", Object.keys(colors)],
            [
              "material",
              "Material",
              ["plywood", "veneer", "boucle", "chenille"],
            ],
          ].map(([key, title, options]) => (
            <label className="field" key={key as string}>
              {title as string}
              <select
                value={params.get(key as string) || ""}
                onChange={(e) => updateQuery(key as string, e.target.value)}
              >
                <option value="">Semua</option>
                {(options as string[]).map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
          ))}
          <button className="button dark" onClick={() => setFilter(false)}>
            Lihat {total} desain
          </button>
          <Link href="/katalog" onClick={() => setFilter(false)}>
            Reset semua
          </Link>
        </Modal>
      )}
    </>
  );
}
function Recent({ products }: { products: Product[] }) {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    try {
      setIds(JSON.parse(localStorage.getItem("lj-recent") || "[]"));
    } catch {}
  }, []);
  if (!ids.length) return null;
  return (
    <section className="section">
      <h2>Terakhir Anda lihat.</h2>
      <ProductRail title="Terakhir dilihat">
        {ids.map((id) => {
          const p = products.find((p) => p.id === id);
          return p ? (
            <Link className="recent-card" key={id} href={"/produk/" + id}>
              <ProductVisual product={p} />
              <h3>{p.name}</h3>
              <span>{money(p.price)} · Rancang lagi</span>
            </Link>
          ) : null;
        })}
      </ProductRail>
      <button
        onClick={() => {
          localStorage.removeItem("lj-recent");
          setIds([]);
        }}
      >
        Hapus riwayat
      </button>
    </section>
  );
}
function Configurator({
  product,
  notify,
  onCart,
}: {
  product: Product;
  notify: (s: string) => void;
  onCart: () => void;
}) {
  const params = useSearchParams();
  const [config, setConfig] = useState<Configuration>(() =>
      defaultConfig(product),
    ),
    [history, setHistory] = useState<Configuration[]>([]),
    [future, setFuture] = useState<Configuration[]>([]),
    [quote, setQuote] = useState<Any | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false),
    [name, setName] = useState("Rancangan saya"),
    [dimension, setDimension] = useState(true),
    [zoom, setZoom] = useState(1),
    [restore, setRestore] = useState<Configuration | null>(null),
    [tab, setTab] = useState("Ukuran"),
    [photo, setPhoto] = useState(false),
    [view, setView] = useState<"2d" | "3d">("2d");
  const fail3d = useCallback(() => {
    setView("2d");
    notify("3D tidak tersedia. Diagram tetap dapat dipakai untuk merancang.");
  }, [notify]);
  const revision = useRef(0);
  const change = (next: Configuration) => {
    setPhoto(false);
    revision.current++;
    setHistory((h) => [...h.slice(-29), config]);
    setFuture([]);
    setConfig(next);
    setQuote(null);
    setLoading(true);
  };
  useEffect(() => {
    const current = defaultConfig(product);
    const requestedColor = params.get("color");
    if (requestedColor && Object.hasOwn(colors, requestedColor))
      current.colorId = requestedColor as keyof typeof colors;
    setConfig(current);
    setHistory([]);
    setFuture([]);
    setQuote(null);
    try {
      const recent = JSON.parse(localStorage.getItem("lj-recent") || "[]");
      localStorage.setItem(
        "lj-recent",
        JSON.stringify(
          [
            product.id,
            ...recent.filter((id: string) => id !== product.id),
          ].slice(0, 6),
        ),
      );
      const draft = localStorage.getItem("lj-draft-" + product.id);
      if (draft) setRestore(JSON.parse(draft));
    } catch {}
    const design = params.get("design"),
      share = params.get("share");
    if (design || share)
      api(design ? "designs/" + design : "shares/" + share)
        .then((d) => {
          setConfig(d.configuration);
          if (d.name) setName(d.name);
          setRestore(null);
        })
        .catch((e) => notify(e.message));
  }, [
    product.id,
    params.get("design"),
    params.get("share"),
    params.get("color"),
  ]);
  useEffect(() => {
    const current = ++revision.current;
    const controller = new AbortController();
    setQuote(null);
    setLoading(true);
    setError("");
    const timer = setTimeout(() => {
      ensureSession()
        .then(() =>
          fetch("/v1/quotes", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ configuration: config }),
            signal: controller.signal,
          }),
        )
        .then(async (r) => {
          const d = await r.json();
          if (!r.ok) throw new Error(d.message);
          return d;
        })
        .then((q) => {
          if (current === revision.current) {
            setQuote(q);
            localStorage.setItem(
              "lj-draft-" + product.id,
              JSON.stringify(config),
            );
          }
        })
        .catch((e) => {
          if (e.name !== "AbortError" && current === revision.current)
            setError(e.message);
        })
        .finally(() => {
          if (current === revision.current) setLoading(false);
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [config, product.id]);
  const setDimensionValue = (key: "width" | "height", value: number) =>
    change({
      ...config,
      dimensionsMm: { ...config.dimensionsMm, [key]: value * 10 },
    });
  async function save() {
    setSaving(true);
    try {
      await api("designs", "POST", { name, configuration: config });
      notify("Rancangan tersimpan di akun sesi ini.");
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <section className="configurator">
        <div className="preview-pane">
          <p className="breadcrumb">
            <Link href="/">Beranda</Link> / <Link href="/katalog">Produk</Link>{" "}
            / {product.name}
          </p>
          <div className="preview-art" style={{ transform: `scale(${zoom})` }}>
            {photo ? (
              <img
                className="config-concept-photo"
                src={`/images/${product.id}-concept.webp`}
                alt={`Foto konsep ${product.name}, bukan pratinjau konfigurasi aktif`}
              />
            ) : view === "3d" ? (
              <Scene3D configuration={config} onError={fail3d} />
            ) : (
              <ProductVisual
                product={product}
                configuration={config}
                dimensions={dimension}
              />
            )}
          </div>
          {["senada", "sela", "temu"].includes(product.id) && (
            <div
              className="config-gallery"
              role="group"
              aria-label="Tampilan produk"
            >
              <button
                aria-label="Rancangan Anda"
                aria-pressed={!photo}
                onClick={() => setPhoto(false)}
              >
                <ProductVisual product={product} configuration={config} />
                <span>Rancangan Anda</span>
              </button>
              <button aria-pressed={photo} onClick={() => setPhoto(true)}>
                <img src={`/images/${product.id}-concept.webp`} alt="" />
                <span>Foto konsep</span>
              </button>
            </div>
          )}
          <div className="preview-tools">
            {["storage", "sofa"].includes(config.kind) && (
              <button
                aria-pressed={view === "3d"}
                onClick={() => {
                  setPhoto(false);
                  setView(view === "3d" ? "2d" : "3d");
                }}
              >
                {view === "3d" ? "Diagram 2D" : "Lihat 3D"}
              </button>
            )}
            <button
              onClick={() => setZoom((v) => Math.min(1.25, v + 0.1))}
              aria-label="Perbesar preview"
            >
              ＋
            </button>
            <button
              onClick={() => setZoom((v) => Math.max(0.65, v - 0.1))}
              aria-label="Perkecil preview"
            >
              −
            </button>
            <button
              onClick={() => {
                setZoom(1);
                setDimension(true);
              }}
            >
              Reset tampilan
            </button>
            <button
              aria-pressed={dimension}
              onClick={() => setDimension(!dimension)}
            >
              Ukuran
            </button>
          </div>
          <p className="preview-note">
            {photo
              ? "Foto konsep AI · perubahan desain ditampilkan pada Rancangan Anda."
              : view === "3d"
                ? "Geser untuk memutar · scroll untuk zoom · model parametrik."
                : "Preview diagram parametrik · warna layar dapat berbeda dari material asli."}
          </p>
        </div>
        <div className="config-panel">
          <span className="eyebrow">{product.line} / BUAT JADI MILIK ANDA</span>
          <h1>{product.name}</h1>
          <p className="muted">{product.description}</p>
          <p>{product.saleMode === "ready" ? `Produk siap jual · stok ${product.stock || 0}` : "Dibuat sesuai pesanan. Spesifikasi dan harga akhir perlu disepakati."}</p>
          {product.realPhoto && <img className="commerce-photo" src={product.realPhoto} alt={"Foto asli " + product.name} />}
          {product.materialInfo && <p>Bahan: {product.materialInfo}</p>}
          {product.leadTime && <p>Estimasi: {product.leadTime}</p>}
          {product.verified && <p>Harga ukuran standar: {money(product.confirmedPrice || 0)}. Perubahan desain memerlukan penawaran ulang.</p>}
          {restore && (
            <Notice>
              Draft sebelumnya tersedia.{" "}
              <button
                onClick={() => {
                  change(restore);
                  setRestore(null);
                }}
              >
                Pulihkan
              </button>
              <button onClick={() => setRestore(null)}>Abaikan</button>
            </Notice>
          )}
          <div
            className="config-tabs"
            role="tablist"
            aria-label="Pengaturan desain"
          >
            {["Ukuran", "Material", "Detail"].map((t) => (
              <button
                role="tab"
                id={"config-tab-" + t}
                aria-controls="config-options"
                tabIndex={tab === t ? 0 : -1}
                aria-selected={tab === t}
                key={t}
                onClick={() => setTab(t)}
                onKeyDown={(e) => {
                  const tabs = ["Ukuran", "Material", "Detail"];
                  if (
                    ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)
                  ) {
                    e.preventDefault();
                    const index =
                      e.key === "Home"
                        ? 0
                        : e.key === "End"
                          ? 2
                          : (tabs.indexOf(t) +
                              (e.key === "ArrowRight" ? 1 : 2)) %
                            3;
                    setTab(tabs[index]);
                    document
                      .getElementById("config-tab-" + tabs[index])
                      ?.focus();
                  }
                }}
              >
                {t}
              </button>
            ))}
          </div>
          <div
            id="config-options"
            className="config-controls"
            role="tabpanel"
            aria-labelledby={"config-tab-" + tab}
          >
            {tab === "Ukuran" && (
              <>
                {config.kind === "storage" ? (
                  <>
                    <div className="control-heading">
                      Komposisi <span>{config.sections} kolom</span>
                    </div>
                    <div className="segments">
                      {["grid", "frame"].map((p) => (
                        <button
                          key={p}
                          className={config.pattern === p ? "active" : ""}
                          onClick={() =>
                            change({
                              ...config,
                              pattern: p as "grid" | "frame",
                            })
                          }
                        >
                          {p === "grid" ? "Grid" : "Frame"}
                        </button>
                      ))}
                    </div>
                    {(["width", "height"] as const).map((k) => (
                      <div className="dimension-control" key={k}>
                        <label htmlFor={k}>
                          {k === "width" ? "Lebar" : "Tinggi"}
                        </label>
                        <div>
                          <input
                            id={k}
                            aria-label={
                              (k === "width" ? "Lebar" : "Tinggi") + " cm"
                            }
                            type="number"
                            min={40}
                            max={k === "width" ? 320 : 220}
                            step={1}
                            value={config.dimensionsMm[k] / 10}
                            onChange={(e) =>
                              setDimensionValue(k, Number(e.target.value))
                            }
                          />
                          <span>cm</span>
                        </div>
                        <input
                          aria-label={"Slider " + k}
                          type="range"
                          min="40"
                          max={k === "width" ? 320 : 220}
                          value={config.dimensionsMm[k] / 10}
                          onChange={(e) =>
                            setDimensionValue(k, Number(e.target.value))
                          }
                        />
                      </div>
                    ))}
                    <div className="control-heading">Kedalaman</div>
                    <div className="segments">
                      {[240, 320, 400, 500].map((d) => (
                        <button
                          className={
                            config.dimensionsMm.depth === d ? "active" : ""
                          }
                          key={d}
                          onClick={() =>
                            change({
                              ...config,
                              dimensionsMm: {
                                ...config.dimensionsMm,
                                depth: d as 240 | 320 | 400 | 500,
                              },
                            })
                          }
                        >
                          {d / 10} cm
                        </button>
                      ))}
                    </div>
                    <label className="field">
                      Jumlah kolom
                      <select
                        value={config.sections}
                        onChange={(e) => {
                          const n = Number(e.target.value);
                          if (
                            n < config.sections &&
                            config.compartments
                              .slice(n)
                              .some((x) => x !== "open") &&
                            !confirm(
                              "Kolom berisi pintu/laci akan dihapus. Lanjutkan?",
                            )
                          )
                            return;
                          change({
                            ...config,
                            sections: n,
                            compartments: Array.from(
                              { length: n },
                              (_, i) => config.compartments[i] || "open",
                            ),
                          });
                        }}
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>
                    </label>
                  </>
                ) : config.kind === "sofa" ? (
                  <>
                    <p>Modul tersambung, masing-masing lebar 80 cm.</p>
                    <div className="module-grid">
                      {Array.from({ length: 8 }, (_, idx) => {
                        const x = idx % 4,
                          y = Math.floor(idx / 4),
                          m = config.modules.find(
                            (m) => m.x === x && m.y === y,
                          );
                        return (
                          <button
                            className={m ? "active" : ""}
                            key={idx}
                            aria-label={
                              (m ? "Hapus" : "Tambah") +
                              ` modul ${x + 1},${y + 1}`
                            }
                            onClick={() => {
                              const modules = m
                                ? config.modules.filter((n) => n.id !== m.id)
                                : [
                                    ...config.modules,
                                    { id: crypto.randomUUID(), x, y },
                                  ];
                              if (!modules.length) return;
                              change({
                                ...config,
                                modules,
                                dimensionsMm: {
                                  ...config.dimensionsMm,
                                  width:
                                    (Math.max(...modules.map((m) => m.x)) + 1) *
                                    800,
                                },
                              });
                            }}
                          >
                            {m ? "Modul ×" : "＋"}
                          </button>
                        );
                      })}
                    </div>
                    <p>
                      Lebar {config.dimensionsMm.width / 10} cm ·{" "}
                      {config.modules.length} modul
                    </p>
                    <div className="segments">
                      {[800, 1000].map((d) => (
                        <button
                          className={
                            config.dimensionsMm.depth === d ? "active" : ""
                          }
                          key={d}
                          onClick={() =>
                            change({
                              ...config,
                              dimensionsMm: {
                                ...config.dimensionsMm,
                                depth: d as 800 | 1000,
                              },
                            })
                          }
                        >
                          {d === 800 ? "Standar 80" : "Dalam 100"} cm
                        </button>
                      ))}
                    </div>
                  </>
                ) : config.kind === "gift" ? (
                  <label className="field">
                    Nominal hadiah sandbox (IDR)
                    <input
                      type="number"
                      min="100000"
                      max="5000000"
                      step="100000"
                      value={config.giftAmount}
                      onChange={(e) =>
                        change({
                          ...config,
                          giftAmount: Number(e.target.value),
                        })
                      }
                    />
                    <small>
                      Penjualan demo saja. Kode sandbox diterbitkan setelah
                      status paid; saldo dapat dipakai saat checkout demo.
                    </small>
                  </label>
                ) : (
                  <p>
                    Sampel demonstrasi 1 set. Stok dan kebijakan sampel asli
                    belum dikonfirmasi.
                  </p>
                )}
              </>
            )}
            {tab === "Material" && (
              <>
                <label className="field">
                  Material
                  <select
                    value={config.materialId}
                    onChange={(e) =>
                      change({
                        ...config,
                        materialId: e.target
                          .value as Configuration["materialId"],
                      })
                    }
                  >
                    {(config.kind === "sofa"
                      ? ["boucle", "chenille"]
                      : config.kind === "gift"
                        ? ["paper"]
                        : ["plywood", "veneer"]
                    ).map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </label>
                <p>
                  Warna: <strong>{config.colorId}</strong>
                </p>
                <div className="swatches">
                  {Object.entries(colors).map(([id, color]) => (
                    <button
                      key={id}
                      style={{ background: color }}
                      aria-label={"Warna " + id}
                      aria-pressed={config.colorId === id}
                      onClick={() =>
                        change({
                          ...config,
                          colorId: id as Configuration["colorId"],
                        })
                      }
                    >
                      {config.colorId === id ? "✓" : ""}
                    </button>
                  ))}
                </div>
                <Link className="text-link" href="/produk/sampel">
                  Kenali sampel material
                </Link>
              </>
            )}
            {tab === "Detail" && (
              <>
                {config.kind === "storage" && (
                  <>
                    <label className="checkbox">
                      <input
                        type="checkbox"
                        checked={config.backPanel}
                        onChange={(e) =>
                          change({ ...config, backPanel: e.target.checked })
                        }
                      />{" "}
                      Panel belakang
                    </label>
                    <div className="segments">
                      {["feet", "legs"].map((b) => (
                        <button
                          key={b}
                          className={config.base === b ? "active" : ""}
                          onClick={() =>
                            change({ ...config, base: b as "feet" | "legs" })
                          }
                        >
                          {b === "feet" ? "Kaki rendah" : "Kaki tinggi"}
                        </button>
                      ))}
                    </div>
                    {config.compartments.map((v, index) => (
                      <label className="field" key={index}>
                        Kompartemen {index + 1}
                        <select
                          value={v}
                          onChange={(e) =>
                            change({
                              ...config,
                              compartments: config.compartments.map((c, i) =>
                                i === index
                                  ? (e.target.value as
                                      "open" | "door" | "drawer")
                                  : c,
                              ),
                            })
                          }
                        >
                          <option value="open">Terbuka</option>
                          <option value="door">Pintu</option>
                          <option value="drawer">Laci</option>
                        </select>
                      </label>
                    ))}
                  </>
                )}
                {config.kind === "sofa" && (
                  <>
                    <label className="field">
                      Sandaran tangan
                      <select
                        value={config.armrest}
                        onChange={(e) =>
                          change({
                            ...config,
                            armrest: e.target.value as Configuration["armrest"],
                          })
                        }
                      >
                        {["none", "left", "right", "both"].map((a) => (
                          <option key={a}>{a}</option>
                        ))}
                      </select>
                    </label>
                    {(["ottoman", "cushion"] as const).map((a) => (
                      <label className="checkbox" key={a}>
                        <input
                          type="checkbox"
                          checked={config.accessories.includes(a)}
                          onChange={(e) =>
                            change({
                              ...config,
                              accessories: e.target.checked
                                ? [...config.accessories, a]
                                : config.accessories.filter((v) => v !== a),
                            })
                          }
                        />
                        {a}
                      </label>
                    ))}
                  </>
                )}
                <label className="field">
                  Nama rancangan
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={100}
                  />
                </label>
              </>
            )}
          </div>
          <div className="history-actions">
            <button
              disabled={!history.length}
              onClick={() => {
                setFuture((f) => [config, ...f]);
                setConfig(history[history.length - 1]);
                setHistory((h) => h.slice(0, -1));
                setQuote(null);
              }}
            >
              ↶ Undo
            </button>
            <button
              disabled={!future.length}
              onClick={() => {
                setHistory((h) => [...h, config]);
                setConfig(future[0]);
                setFuture((f) => f.slice(1));
                setQuote(null);
              }}
            >
              Redo ↷
            </button>
            <button
              onClick={() => {
                if (confirm("Reset rancangan ke ukuran awal?"))
                  change(defaultConfig(product));
              }}
            >
              Reset
            </button>
          </div>
          <div className="quote-box" aria-live="polite">
            {product.category === "Lemari" && (
              <div className="custom-bridge">
                <Link
                  className="button dark"
                  href={
                    "/custom-order?" +
                    new URLSearchParams({
                      productId: product.id,
                      model: product.name,
                      width: String(config.dimensionsMm.width / 10),
                      height: String(config.dimensionsMm.height / 10),
                      depth: String(config.dimensionsMm.depth / 10),
                      color: config.colorId,
                      material: config.materialId,
                    })
                  }
                >
                  Ajukan rancangan ke pengelola
                </Link>
                <p>
                  Spesifikasi ini dibawa ke formulir pesanan. Penawaran Job
                  Order Costing disusun setelah pemeriksaan pengelola.
                </p>
              </div>
            )}
            {error ? (
              <p className="error">{error}</p>
            ) : (
              <>
                <span>Estimasi sandbox</span>
                <strong>
                  {loading
                    ? "Menghitung…"
                    : quote
                      ? money(quote.total)
                      : "Belum tersedia"}
                </strong>
              </>
            )}
          </div>
          <div className="config-cta">
            <button
              className="button dark"
              disabled={!quote || loading || saving}
              onClick={async () => {
                setSaving(true);
                try {
                  await api(
                    "cart/items",
                    "POST",
                    {
                      quoteId: quote!.id,
                      configurationHash: quote!.configurationHash,
                      quantity: 1,
                    },
                    crypto.randomUUID(),
                  );
                  onCart();
                  notify("Rancangan ditambahkan ke keranjang.");
                } catch (e) {
                  notify((e as Error).message);
                } finally {
                  setSaving(false);
                }
              }}
            >
              Tambah ke keranjang
            </button>
            <button
              className="button outline"
              disabled={saving || !quote}
              onClick={save}
            >
              ♡ Simpan desain
            </button>
          </div>
          <p className="fine">
            Harga dihitung server · berlaku 15 menit · tanpa transaksi nyata.
          </p>
          <details>
            <summary>Rincian estimasi harga</summary>
            {quote &&
              Object.entries(quote.breakdown)
                .filter(([, v]) => typeof v === "number")
                .map(([k, v]) => (
                  <p key={k}>
                    {k}: {money(Number(v))}
                  </p>
                ))}
          </details>
        </div>
      </section>
      <section className="section product-details">
        <h2>
          Setiap detail,
          <br />
          punya tempatnya.
        </h2>
        {[
          "Material & finishing",
          "Pengiriman & perakitan",
          "Keamanan & perawatan",
        ].map((title) => (
          <details key={title}>
            <summary>{title}</summary>
            <p>
              Spesifikasi, batas produksi, ongkir dan garansi aktual membutuhkan
              verifikasi Lancar Jaya. Rancangan ini menggunakan aturan demo,
              bukan spesifikasi siap potong.
            </p>
            <Link href="/bantuan">Diskusikan rancangan</Link>
          </details>
        ))}
      </section>
    </>
  );
}
function Checkout({
  notify,
  onDone,
  products,
}: {
  notify: (s: string) => void;
  onDone: () => void;
  products: Product[];
}) {
  const router = useRouter();
  const [cart, setCart] = useState<Any | null>(null),
    [assembly, setAssembly] = useState(false),
    [coupon, setCoupon] = useState(""),
    [giftCode, setGiftCode] = useState(""),
    [totals, setTotals] = useState<Any | null>(null),
    [totalError, setTotalError] = useState(""),
    [busy, setBusy] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState<Any[]>([]);
  const key = useRef("");
  useEffect(() => {
    key.current = crypto.randomUUID();
    api("commerce/profile").then(p => setSavedAddresses(p.addresses.map((a: Any) => ({...a, email:p.email})))).catch(() => {});
    api("cart")
      .then(setCart)
      .catch((e) => notify(e.message));
  }, []);
  useEffect(() => {
    let active = true;
    setTotals(null);
    const timer = setTimeout(
      () =>
        api("checkout/preview", "POST", { assembly, coupon, giftCode })
          .then((r) => {
            if (active) {
              setTotals(r);
              setTotalError("");
            }
          })
          .catch((e) => {
            if (active) setTotalError(e.message);
          }),
      300,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [assembly, coupon, giftCode, cart]);
  const shipping = totals?.shipping || 0,
    total = totals?.total || 0;
  return (
    <section className="section">
      <span className="eyebrow">CHECKOUT SANDBOX</span>
      <h1>Periksa setiap detail.</h1>
      <Notice>
        Mode pengujian. Gunakan data sintetis. Tidak ada pembayaran, pengiriman,
        atau produksi nyata.
      </Notice>
      {cart?.items.length ? (
        <form
          className="cart-layout"
          onSubmit={async (e) => {
            e.preventDefault();
            const viaWhatsApp =
              (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                "value",
              ) === "whatsapp";
            const chatWindow = viaWhatsApp
              ? window.open("about:blank", "_blank")
              : null;
            if (chatWindow) chatWindow.opener = null;
            setBusy(true);
            const f = new FormData(e.currentTarget);
            try {
              const contact = Object.fromEntries(
                ["name", "email", "address", "city", "postcode", "notes"].map(
                  (k) => [k, f.get(k) || ""],
                ),
              );
              const order = await api(
                "checkout",
                "POST",
                { contact, assembly, coupon, giftCode, expectedTotal: total },
                key.current,
              );
              onDone();
              if (viaWhatsApp) {
                const url = orderWhatsAppUrl(
                  order,
                  Object.fromEntries(products.map((p) => [p.id, p.name])),
                );
                if (chatWindow) chatWindow.location.href = url;
                else
                  notify(
                    "Pesanan tersimpan. Klik Lanjutkan ke WhatsApp pada halaman pesanan untuk membuka chat.",
                  );
              }
              router.push("/pesanan/" + order.id);
            } catch (e) {
              chatWindow?.close();
              notify((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="form-stack">
            {!!savedAddresses.length && <label className="field">Gunakan alamat tersimpan<select defaultValue="" onChange={e => {const a=savedAddresses[Number(e.target.value)];if(!a)return;const form=e.currentTarget.form;for(const name of ["name","email","address","city","postcode"]) { const input=form?.elements.namedItem(name) as HTMLInputElement; if(input)input.value=a[name]||""; }}}><option value="" disabled>Pilih alamat</option>{savedAddresses.map((a,n)=><option key={n} value={n}>{a.label}</option>)}</select></label>}
            {[
              ["name", "Nama penerima", "text", "name"],
              ["email", "Email", "email", "email"],
              ["address", "Alamat", "text", "street-address"],
              ["city", "Kota", "text", "address-level2"],
              ["postcode", "Kode pos (5 angka)", "text", "postal-code"],
              ["notes", "Catatan akses lokasi (opsional)", "text", "off"],
            ].map(([name, label, type, auto]) => (
              <label className="field" key={name}>
                {label}
                <input
                  name={name}
                  type={type}
                  autoComplete={auto}
                  required={name !== "notes"}
                  maxLength={name === "postcode" ? 5 : 200}
                  pattern={name === "postcode" ? "[0-9]{5}" : undefined}
                  inputMode={name === "postcode" ? "numeric" : undefined}
                />
              </label>
            ))}
            <label className="checkbox">
              <input
                type="checkbox"
                checked={assembly}
                onChange={(e) => setAssembly(e.target.checked)}
              />{" "}
              Tambahkan perakitan demo {money(200000)}
            </label>
            <label className="field">
              Kupon sandbox
              <input
                value={coupon}
                onChange={(e) => setCoupon(e.target.value)}
                placeholder="DEMO10"
              />
              <small>
                10%, maksimal Rp300.000; minimum Rp500.000; 1× per sesi; tidak
                berlaku untuk gift card.
              </small>
            </label>
            <label className="field">
              Kode kartu hadiah sandbox
              <input
                value={giftCode}
                onChange={(e) => setGiftCode(e.target.value)}
                autoComplete="off"
              />
            </label>
          </div>
          <aside className="summary">
            <h2>Ringkasan pesanan</h2>
            {cart.items.map((i: Any) => (
              <div key={i.id}>
                {i.quantity} × {i.quote.configuration.productId}
                <span>{money(i.quantity * i.quote.total)}</span>
              </div>
            ))}
            <div>
              Pengiriman demo <span>{money(shipping)}</span>
            </div>
            <div>
              Perakitan <span>{money(assembly ? 200000 : 0)}</span>
            </div>
            <div>
              Pajak sandbox <span>{money(0)}</span>
            </div>
            <div>
              Diskon <span>−{money(totals?.discount || 0)}</span>
            </div>
            <div>
              Saldo hadiah <span>−{money(totals?.giftCredit || 0)}</span>
            </div>
            <div className="total">
              Total <strong>{totals ? money(total) : "Menghitung…"}</strong>
            </div>
            {totalError && (
              <p className="error" role="alert">
                {totalError}
              </p>
            )}
            <p>
              Tidak ada tanggal produksi/transit yang dijanjikan. Ketentuan
              produksi belum final.
            </p>
            <label className="checkbox">
              <input type="checkbox" required />
              Saya memahami <Link href="/syarat">ketentuan sandbox</Link>.
            </label>
            <p>
              Dengan membuka WhatsApp, rincian barang, nama, dan alamat penerima
              akan dimasukkan ke pesan untuk pengelola. Periksa kembali lalu
              tekan Kirim di WhatsApp.
            </p>
            <button
              type="submit"
              name="checkoutAction"
              value="whatsapp"
              className="button dark"
              disabled={busy || !totals}
            >
              {busy ? "Menyimpan pesanan…" : "Buat pesanan & buka WhatsApp"}
            </button>
            <button
              type="submit"
              name="checkoutAction"
              value="save"
              className="button outline"
              disabled={busy || !totals}
            >
              {busy ? "Membuat pesanan…" : "Buat pesanan demo " + money(total)}
            </button>
          </aside>
        </form>
      ) : (
        <Notice>
          Keranjang belum siap.{" "}
          <Link href="/keranjang">Kembali ke keranjang</Link>
        </Notice>
      )}
    </section>
  );
}
function Admin({
  data,
  notify,
  reload,
}: {
  data: Any | null;
  notify: (s: string) => void;
  reload: () => void;
}) {
  const [key, setKey] = useState(""),
    [tab, setTab] = useState("orders");
  return (
    <section className="section">
      <span className="eyebrow">OPERASIONAL SANDBOX</span>
      <h1>Studio Lancar Jaya.</h1>
      <div className="inline-actions">
        <Link className="button outline" href="/admin/custom-orders">
          Pesanan kustom & biaya Job Order Costing
        </Link>
      </div>
      {!data ? (
        <form
          className="form-stack narrow"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api("auth/admin", "POST", { key });
              setKey("");
              reload();
              notify("Sesi staf aktif.");
            } catch (e) {
              notify((e as Error).message);
            }
          }}
        >
          <p>
            Akses memerlukan ADMIN_KEY dari environment server. Tidak ada kata
            sandi admin bawaan.
          </p>
          <label className="field">
            Kunci staf
            <input
              type="password"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              required
              autoComplete="current-password"
            />
          </label>
          <button className="button dark">Masuk staf</button>
        </form>
      ) : (
        <>
          <div className="category-pills">
            {[
              "orders",
              "products",
              "pages",
              "tickets",
              "applications",
              "production",
              "audit",
            ].map((t) => (
              <button
                className={tab === t ? "active" : ""}
                key={t}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="admin-list">
            {data[tab]?.map((r: Any) => (
              <article key={r.id}>
                <h3>
                  {r.name ||
                    r.title ||
                    r.company ||
                    r.topic ||
                    r.action ||
                    r.id}
                </h3>
                {tab === "products" || tab === "pages" ? (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      const payload =
                        tab === "products"
                          ? {
                              name: f.get("name"),
                              description: f.get("description"),
                              active: f.get("active") === "on",
                              expectedVersion: r.version,
                            }
                          : {
                              title: f.get("title"),
                              eyebrow: f.get("eyebrow"),
                              body: f.get("body"),
                              expectedVersion: r.version,
                            };
                      try {
                        await api(`admin/${tab}/${r.id}`, "PATCH", payload);
                        reload();
                        notify("Perubahan disimpan dan diaudit.");
                      } catch (e) {
                        notify((e as Error).message);
                      }
                    }}
                  >
                    {(tab === "products"
                      ? ["name", "description"]
                      : ["title", "eyebrow", "body"]
                    ).map((k) => (
                      <label className="field" key={k}>
                        {k}
                        <input name={k} defaultValue={r[k]} required />
                      </label>
                    ))}
                    {tab === "products" && (
                      <label className="checkbox">
                        <input
                          name="active"
                          type="checkbox"
                          defaultChecked={r.active}
                        />
                        Produk aktif
                      </label>
                    )}
                    <button className="button outline">
                      Simpan versi {r.version + 1}
                    </button>
                  </form>
                ) : (
                  <>
                    <p>Status: {r.status || r.action || "tercatat"}</p>
                    {r.total && <p>{money(r.total)}</p>}
                    {tab === "orders" && (
                      <button
                        className="button outline"
                        disabled={r.status !== "paid"}
                        onClick={async () => {
                          try {
                            await api("admin/production", "POST", {
                              orderId: r.id,
                            });
                            reload();
                            notify("Spesifikasi produksi demo dibuat.");
                          } catch (e) {
                            notify((e as Error).message);
                          }
                        }}
                      >
                        Buat job produksi
                      </button>
                    )}
                    {tab === "tickets" && (
                      <>
                        <p>{r.message}</p>
                        <button
                          className="button outline"
                          onClick={async () => {
                            await api("admin/tickets/" + r.id, "PATCH", {
                              status: r.status === "open" ? "resolved" : "open",
                            });
                            reload();
                          }}
                        >
                          Ubah status
                        </button>
                      </>
                    )}
                    {tab === "production" && (
                      <pre>{JSON.stringify(r.items, null, 2)}</pre>
                    )}
                  </>
                )}
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
function SimpleForm({
  fields,
  endpoint,
  label,
  onSuccess,
}: {
  fields: string[][];
  endpoint: string;
  label: string;
  onSuccess: () => void;
}) {
  const [state, setState] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setState("");
    try {
      await api(
        endpoint,
        "POST",
        Object.fromEntries(new FormData(e.currentTarget)),
      );
      setState("Data berhasil disimpan.");
      onSuccess();
    } catch (e) {
      setState((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="form-stack">
      {fields.map(([name, label, type]) => (
        <label className="field" key={name}>
          {label}
          {type === "textarea" ? (
            <textarea name={name} required minLength={2} maxLength={2000} />
          ) : type === "select" ? (
            <select name={name}>
              {["Desain", "Pesanan", "Perakitan", "Retur", "Lainnya"].map(
                (t) => (
                  <option key={t}>{t}</option>
                ),
              )}
            </select>
          ) : (
            <input
              name={name}
              type={type}
              autoComplete={
                name === "email" ? "email" : name === "name" ? "name" : "off"
              }
              required
              minLength={2}
              maxLength={200}
            />
          )}
        </label>
      ))}
      <button className="button dark" disabled={busy}>
        {busy ? "Menyimpan…" : label}
      </button>
      <p role="status">{state}</p>
    </form>
  );
}
function Newsletter() {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <section className="newsletter">
      <div>
        <span className="eyebrow">KABAR DARI STUDIO</span>
        <h2>Ide segar untuk ruang Anda.</h2>
        <p>Inspirasi, material, dan cerita baru. Saat layanan live tersedia.</p>
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const f = new FormData(e.currentTarget);
          try {
            const d = await api("newsletter", "POST", {
              email: f.get("email"),
              consent: f.get("consent") === "on",
            });
            setMessage(d.message);
          } catch (e) {
            setMessage((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="newsletter-input">
          <label className="sr-only" htmlFor="newsletter-email">
            Alamat email
          </label>
          <input
            id="newsletter-email"
            name="email"
            type="email"
            placeholder="Alamat email Anda"
            required
          />
          <button aria-label="Daftar newsletter" disabled={busy}>
            Daftar
          </button>
        </div>
        <label className="checkbox">
          <input name="consent" type="checkbox" required />
          Saya setuju menyimpan persetujuan newsletter.{" "}
          <Link href="/privasi">Privasi</Link>
        </label>
        <p role="status">{message}</p>
        <button
          type="button"
          className="text-link"
          onClick={async (e) => {
            const form = e.currentTarget.closest("form")!;
            const input =
              form.querySelector<HTMLInputElement>("input[type=email]")!;
            if (!input.reportValidity()) return;
            try {
              await api("newsletter/unsubscribe", "POST", {
                email: input.value,
              });
              setMessage("Persetujuan dihapus.");
            } catch (e) {
              setMessage((e as Error).message);
            }
          }}
        >
          Batalkan langganan
        </button>
      </form>
    </section>
  );
}
