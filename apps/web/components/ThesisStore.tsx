"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { type Product } from "../../../packages/domain";
import CampaignHero from "./CampaignHero";
import ProductVisual from "./ProductVisual";
import CustomOrders, { CustomRequest } from "./CustomOrders";

const steps = [
  [
    "01",
    "Ceritakan kebutuhan Anda.",
    "Pilih contoh lemari, lalu isi ukuran, model, bahan, warna, finishing, dan aksesori.",
  ],
  [
    "02",
    "Kami periksa detailnya.",
    "Pengelola meninjau spesifikasi dan menyusun kebutuhan bahan, jam kerja, serta penawaran.",
  ],
  [
    "03",
    "Sepakati setiap detail.",
    "Tinjau penawaran. Ajukan revisi atau berikan persetujuan pada versi yang sudah sesuai.",
  ],
];
export default function ThesisStore({
  path,
  products,
  apiError,
}: {
  path: string[];
  products: Product[];
  apiError: boolean;
}) {
  const route = path[0] || "home";
  const header = useRef<HTMLElement>(null);
  const [mobile, setMobile] = useState(false);
  const [query, setQuery] = useState("");
  const wardrobe = products.filter((p) => p.category === "Lemari");
  useEffect(() => {
    const update = () =>
      header.current?.classList.toggle("is-scrolled", window.scrollY > 48);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  const links = [
    ["Koleksi", "/katalog", ["katalog", "produk"]],
    ["Cara pesan", "/cara-pesan", ["cara-pesan"]],
    [
      "Pesanan saya",
      "/pesanan-custom",
      ["pesanan-custom", "custom-order", "akun"],
    ],
    ["Tentang", "/tentang", ["tentang"]],
  ] as const;
  const process = (
    <section className="section thesis-process">
      <span className="eyebrow">DARI IDE MENJADI KESEPAKATAN</span>
      <h2>
        Pesanan personal.
        <br />
        <span>Proses yang jelas.</span>
      </h2>
      <div className="thesis-step-grid">
        {steps.map(([n, title, body]) => (
          <article key={n}>
            <span>{n}</span>
            <h3>{title}</h3>
            <p>{body}</p>
          </article>
        ))}
      </div>
      <Link className="button dark" href="/custom-order">
        Ajukan lemari Anda
      </Link>
    </section>
  );
  return (
    <>
      <a className="skip" href="#main">
        Lewati ke konten
      </a>
      <div id="storefront-shell" className="thesis-store">
        <header ref={header} className={route === "home" ? "over-hero" : ""}>
          <Link href="/" className="brand" aria-label="Lancar Jaya beranda">
            lancar jaya<span>FURNITUR KUSTOM · BAWEAN</span>
          </Link>
          <nav className="desktop-nav" aria-label="Navigasi utama">
            {links.map(([label, href, routes]) => (
              <Link
                href={href}
                key={href}
                aria-current={
                  (routes as readonly string[]).includes(route)
                    ? "page"
                    : undefined
                }
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="header-actions">
            <Link
              className="button dark thesis-header-cta"
              href="/custom-order"
            >
              Buat pesanan
            </Link>
            <button
              className="icon mobile-menu"
              aria-label="Buka navigasi"
              aria-expanded={mobile}
              aria-controls="thesis-mobile-nav"
              onClick={() => setMobile(!mobile)}
            >
              {mobile ? "×" : "☰"}
            </button>
          </div>
        </header>
        {mobile && (
          <nav
            id="thesis-mobile-nav"
            className="thesis-mobile-nav"
            aria-label="Navigasi seluler"
            onKeyDown={(e) => {
              if (e.key === "Escape") setMobile(false);
            }}
          >
            {links.map(([label, href]) => (
              <Link key={href} href={href} onClick={() => setMobile(false)}>
                {label}
              </Link>
            ))}
          </nav>
        )}
        <main id="main">
          {apiError && (
            <p className="notice" role="alert">
              Katalog belum terhubung. Periksa server API lokal lalu muat ulang
              halaman.
            </p>
          )}
          {route === "home" && (
            <>
              <CampaignHero thesis />
              <section className="section thesis-intro">
                <span className="eyebrow">LANCAR JAYA · SUWARI, BAWEAN</span>
                <h2>
                  Lemari pilihan Anda.
                  <br />
                  <span>Dimulai dari percakapan.</span>
                </h2>
                <p>
                  Ukuran, bahan, dan detail yang Anda inginkan dicatat dalam
                  satu permintaan. Tinjau penawaran pengelola sebelum
                  menyepakati pesanan.
                </p>
                <div className="inline-actions">
                  <Link href="/custom-order" className="button dark">
                    Mulai pesanan kustom
                  </Link>
                  <Link href="/katalog" className="button outline">
                    Lihat contoh lemari
                  </Link>
                </div>
                <p className="custom-muted">
                  Prototipe penelitian · Fokus awal lemari · Ilustrasi dan nilai
                  biaya menggunakan data simulasi.
                </p>
              </section>
              {process}
              <section className="section thesis-about-strip">
                <div>
                  <span className="eyebrow">BERAWAL DARI USAHA KELUARGA</span>
                  <h2>
                    Dari Contoh,
                    <br />
                    untuk ruang Anda.
                  </h2>
                </div>
                <div>
                  <p>
                    Lancar Jaya merupakan usaha furnitur keluarga di Desa
                    Contoh, Kecamatan Contoh, Pulau Bawean, Kabupaten
                    Gresik.
                  </p>
                  <p>
                    Prototipe ini membantu mengeksplorasi pencatatan pesanan
                    lemari kustom. Pilihan yang benar-benar dilayani dan aturan
                    produksi masih akan dikonfirmasi kepada pengelola.
                  </p>
                  <Link className="text-link" href="/tentang">
                    Kenali Lancar Jaya
                  </Link>
                </div>
              </section>
            </>
          )}
          {route === "katalog" && (
            <section className="section custom-page">
              <span className="eyebrow">KOLEKSI AWAL / LEMARI</span>
              <h1>
                Awal dari
                <br />
                lemari Anda.
              </h1>
              <p className="custom-lead">
                Gunakan contoh sebagai titik awal. Spesifikasi dan harga akhir
                menunggu pemeriksaan serta penawaran pengelola.
              </p>
              <div className="thesis-catalog-tools">
                <span className="custom-status">Lemari · Fokus penelitian</span>
                <label className="field">
                  Cari contoh lemari
                  <input
                    type="search"
                    placeholder="Nama atau model lemari"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
              </div>
              <div className="thesis-catalog-grid">
                {wardrobe
                  .filter((p) =>
                    p.name.toLowerCase().includes(query.toLowerCase()),
                  )
                  .map((p) => (
                    <Link
                      key={p.id}
                      href={"/produk/" + p.id}
                      className="thesis-product"
                    >
                      <div className="thesis-product-art">
                        <ProductVisual product={p} />
                        <span>Ilustrasi contoh · Bukan foto produk nyata</span>
                      </div>
                      <div className="thesis-product-info">
                        <div>
                          <span className="eyebrow">
                            LEMARI / DAPAT DIAJUKAN KUSTOM
                          </span>
                          <h2>{p.name}</h2>
                          <p>
                            Ukuran, bahan, warna, dan detail sesuai permintaan.
                          </p>
                          <strong>Harga melalui penawaran</strong>
                        </div>
                      </div>
                    </Link>
                  ))}
              </div>
              {!wardrobe.filter((p) =>
                p.name.toLowerCase().includes(query.toLowerCase()),
              ).length && (
                <p role="status">
                  Belum ada contoh yang sesuai. Anda tetap dapat mengajukan
                  kebutuhan lemari sendiri.
                </p>
              )}
              <Link className="button outline" href="/custom-order">
                Punya model sendiri? Ajukan di sini
              </Link>
            </section>
          )}
          {route === "produk" && (
            <section className="section custom-page">
              <span className="eyebrow">CONTOH PRODUK / PERMINTAAN KUSTOM</span>
              <div className="custom-split">
                <div className="thesis-product-art">
                  {wardrobe[0] && <ProductVisual product={wardrobe[0]} />}
                  <span>Diagram ilustratif; bukan gambar teknik produksi</span>
                </div>
                <div>
                  <h1>
                    Lemari,
                    <br />
                    cara Anda.
                  </h1>
                  <p className="custom-lead">
                    Sampaikan spesifikasi yang diinginkan. Pengelola memeriksa
                    kebutuhan bahan dan pengerjaan sebelum memberikan penawaran.
                  </p>
                  <p>
                    Formulir mencatat model, ukuran, bahan, warna, finishing,
                    dan aksesori. Pilihan tersebut masih berupa usulan yang
                    memerlukan konfirmasi.
                  </p>
                  <Link href="/custom-order" className="button dark">
                    Ajukan spesifikasi lemari
                  </Link>
                  <p className="custom-muted">
                    Harga tidak ditentukan otomatis dari gambar. Perhitungan
                    biaya dilakukan pengelola per pesanan.
                  </p>
                </div>
              </div>
            </section>
          )}
          {route === "custom-order" && <CustomRequest />}
          {["pesanan-custom", "akun"].includes(route) && <CustomOrders />}
          {route === "admin" && <CustomOrders admin />}
          {route === "cara-pesan" && (
            <>
              {process}
              <section className="section custom-page">
                <h2>Setiap revisi punya riwayat.</h2>
                <p>
                  Perubahan menghasilkan versi spesifikasi baru untuk diperiksa
                  ulang. Penawaran lama tetap dapat dilihat. Persetujuan hanya
                  berlaku pada versi penawaran yang dipilih.
                </p>
                <p className="custom-muted">
                  Pada prototipe ini, persetujuan merupakan skenario uji. Belum
                  ada pembayaran, integrasi kurir, atau proses produksi
                  otomatis.
                </p>
              </section>
            </>
          )}
          {route === "tentang" && (
            <section className="section custom-page">
              <span className="eyebrow">LANCAR JAYA / SUWARI, BAWEAN</span>
              <h1>
                Usaha keluarga.
                <br />
                Cerita yang berlanjut.
              </h1>
              <p className="custom-lead">
                Usaha furnitur keluarga yang dijalankan turun-temurun di Desa
                Contoh, Kecamatan Contoh, Pulau Bawean, Kabupaten Gresik.
              </p>
              <div className="custom-split">
                <h2>
                  Pesanan kustom,
                  <br />
                  lebih tertata.
                </h2>
                <div>
                  <p>
                    Website ini merupakan prototipe penelitian pemesanan
                    furnitur kustom dengan estimasi biaya Job Order Costing.
                    Fokus awalnya adalah lemari, dengan dua peran: pelanggan dan
                    pengelola.
                  </p>
                  <p>
                    Pelanggan mengajukan spesifikasi. Pengelola memeriksa
                    permintaan, mencatat bahan, tenaga kerja, dan overhead,
                    kemudian menyusun penawaran untuk ditinjau pelanggan.
                  </p>
                  <p>
                    Data contoh digunakan untuk menguji alur dan rumus.
                    Ketepatan terhadap biaya produksi nyata belum dievaluasi.
                    Informasi usaha pada halaman ini mengikuti draf peneliti;
                    kebutuhan dan batas layanan masih akan dikonfirmasi melalui
                    wawancara.
                  </p>
                  <Link href="/custom-order" className="button dark">
                    Mulai dari kebutuhan Anda
                  </Link>
                </div>
              </div>
            </section>
          )}
          {![
            "home",
            "katalog",
            "produk",
            "custom-order",
            "pesanan-custom",
            "akun",
            "admin",
            "cara-pesan",
            "tentang",
          ].includes(route) && (
            <section className="section custom-page">
              <span className="eyebrow">ALUR WEBSITE DIPERBARUI</span>
              <h1>
                Mulai dari
                <br />
                pesanan kustom.
              </h1>
              <p className="custom-lead">
                Prototipe kini berfokus pada pengajuan lemari, pemeriksaan
                pengelola, penawaran, revisi, dan persetujuan. Fitur toko demo
                sebelumnya berada di luar alur penelitian ini.
              </p>
              <div className="inline-actions">
                <Link className="button dark" href="/custom-order">
                  Ajukan lemari
                </Link>
                <Link className="button outline" href="/pesanan-custom">
                  Pesanan saya
                </Link>
              </div>
            </section>
          )}
        </main>
        <footer className="thesis-footer">
          <div className="footer-top">
            <Link className="brand" href="/">
              lancar jaya
            </Link>
            <p>
              Desa Contoh, Kecamatan Contoh
              <br />
              Pulau Bawean, Gresik
            </p>
            <div>
              <h3>Pesanan kustom</h3>
              <Link href="/katalog">Contoh lemari</Link>
              <Link href="/custom-order">Ajukan spesifikasi</Link>
              <Link href="/pesanan-custom">Pesanan saya</Link>
            </div>
            <div>
              <h3>Lancar Jaya</h3>
              <Link href="/cara-pesan">Cara pesan</Link>
              <Link href="/tentang">Tentang usaha</Link>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© 2026 Lancar Jaya</span>
            <span>
              PROTOTIPE PENELITIAN · DATA SIMULASI · TANPA PEMBAYARAN NYATA
            </span>
          </div>
        </footer>
      </div>
    </>
  );
}
