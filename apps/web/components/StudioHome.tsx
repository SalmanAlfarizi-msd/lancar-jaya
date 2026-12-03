"use client";
import Link from "next/link";
import { Product, colors, Color } from "../../../packages/domain";
import { useState, type ReactNode } from "react";
import ProductVisual from "./ProductVisual";
import useStudioMotion from "./useStudioMotion";
import CampaignHero from "./CampaignHero";
import ProductRail from "./ProductRail";
import RoomStory from "./RoomStory";
import DesignStories from "./DesignStories";
import Testimonials from "./Testimonials";

export default function StudioHome({
  products,
  card,
}: {
  products: Product[];
  card: (p: Product) => ReactNode;
}) {
  const motionRoot = useStudioMotion();
  const [previewColor, setPreviewColor] = useState<Color | null>(null);
  const senada = products.find((p) => p.id === "senada");
  const featured = ["senada", "sela", "temu"]
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => !!p);
  return (
    <div className="studio-home" ref={motionRoot}>
      <CampaignHero />
      <section className="studio-intro section">
        <span className="eyebrow">SATU RUMAH. BANYAK SISI ANDA.</span>
        <div className="intro-layout">
          <h2>
            Ukuran Anda. Warna Anda.
            <br />
            <span>Furniture dengan cara Anda.</span>
          </h2>
          <div>
            <p>
              Untuk buku yang terus bertambah.
              <br />
              Sudut yang jadi tempat favorit.
              <br />
              Dan semua hal kecil yang membuat
              <br />
              rumah terasa seperti Anda.
            </p>
            <p className="intro-small">
              Mulai dari bentuk yang Anda suka.
              <br />
              Kami beri ruang untuk menjadikannya personal.
            </p>
          </div>
        </div>
        <nav className="category-pills" aria-label="Kategori furniture">
          {[
            "Semua koleksi",
            "Rak buku",
            "Sideboard",
            "Sofa",
            "Lemari",
            "Kabinet TV",
          ].map((c, i) => (
            <Link
              className={i === 0 ? "button dark active" : "button outline"}
              key={c}
              href={
                "/katalog" + (i ? "?category=" + encodeURIComponent(c) : "")
              }
            >
              {c}
            </Link>
          ))}
        </nav>
      </section>
      <section className="family-section section">
        <div className="section-top">
          <div>
            <span className="eyebrow">TEMUKAN YANG COCOK UNTUK ANDA</span>
            <h2>Semuanya berawal dari satu ide.</h2>
          </div>
        </div>
        <div className="family-grid">
          {featured.map((p, i) => (
            <Link href={"/produk/" + p.id} className="family-card" key={p.id}>
              <div>
                <img
                  src={"/images/" + p.id + "-concept.webp"}
                  alt={"Konsep " + p.name}
                  width="1254"
                  height="1254"
                  loading="lazy"
                />
                <span className="family-cta">Rancang milik Anda</span>
              </div>
              <span className="eyebrow">
                0{i + 1} / {p.line}
              </span>
              <h3>
                {i === 0
                  ? "Ruang untuk cerita."
                  : i === 1
                    ? "Rapi, dengan karakter."
                    : "Tempat untuk kembali."}
              </h3>
              <p>{p.category}</p>
            </Link>
          ))}
        </div>
      </section>
      <section className="section studio-collection">
        <div className="section-top">
          <div>
            <span className="eyebrow">TEMUKAN TITIK MULAINYA</span>
            <h2>
              Desain bagus.
              <br />
              Lebih bagus kalau <em>Anda.</em>
            </h2>
          </div>
          <Link className="button outline" href="/katalog">
            Semua koleksi
          </Link>
        </div>
        <ProductRail title="Pilihan furniture" autoLoop>
          {[
            ...featured,
            ...products.filter((p) => !featured.some((f) => f.id === p.id)),
          ]
            .filter((p) => p.kind === "storage" || p.kind === "sofa")
            .map(card)}
        </ProductRail>
        <p className="collection-note">
          Visual konsep untuk inspirasi. Ukuran, susunan, dan harga mengikuti
          rancangan Anda.
        </p>
      </section>
      <section className="studio-color">
        <div className="studio-color-copy">
          <span className="eyebrow">SEDIKIT WARNA. BANYAK KEPRIBADIAN.</span>
          <h2>
            Berani beda?
            <br />
            Bagus.
          </h2>
          <p>
            Terakota yang hangat. Zaitun yang tenang.
            <br />
            Temukan warna yang terasa paling Anda.
          </p>
          <p className="color-instruction">
            Klik warna. Lihat karakter barunya.
          </p>
          <div
            className="studio-swatches"
            role="group"
            aria-label="Coba warna rak"
          >
            {Object.entries(colors).map(([id, color]) => (
              <button
                type="button"
                key={id}
                style={{ background: color }}
                onClick={() => setPreviewColor(id as Color)}
                aria-label={"Coba warna " + id}
                aria-pressed={previewColor === id}
              >
                <span>{id}</span>
              </button>
            ))}
          </div>
          <p className="color-status" aria-live="polite">
            {previewColor
              ? `Pilihan Anda: ${previewColor}.`
              : "Mulai dengan warna favorit Anda."}
          </p>
          {previewColor && (
            <Link
              className="text-link color-catalog"
              href={"/katalog?color=" + previewColor}
            >
              Jelajahi koleksi {previewColor}
            </Link>
          )}
          <Link href="/produk/senada" className="button dark">
            Mainkan ide Anda
          </Link>
        </div>
        <div className="studio-color-art">
          <span className="floating-note">
            {previewColor ? `Pilihan ${previewColor}.` : "Sedikit merah."}
            <br />
            Banyak cerita.
          </span>
          {previewColor && senada ? (
            <div className="live-color-preview" key={previewColor}>
              <ProductVisual product={{ ...senada, colorId: previewColor }} />
              <button
                className="preview-photo-button"
                onClick={() => setPreviewColor(null)}
              >
                ↶ Lihat foto konsep
              </button>
            </div>
          ) : (
            <img
              src="/images/senada-concept.webp"
              alt="Ilustrasi konsep rak terakota dengan kompartemen terbuka"
              width="1254"
              height="1254"
              loading="lazy"
            />
          )}
          <span className="art-caption">
            SENADA / {(previewColor || "terakota").toUpperCase()}{" "}
            <small>
              {previewColor ? "Diagram warna · ilustrasi" : "Visual konsep AI"}
            </small>
          </span>
        </div>
      </section>
      <DesignStories />
      <RoomStory />
      <section className="studio-journal">
        <div className="journal-image">
          <img
            src="/interior-concept.webp"
            alt="Ilustrasi konsep ruang hangat dengan rak terakota dan kursi zaitun"
            width="1916"
            height="821"
            loading="lazy"
          />
          <small>Ilustrasi konsep AI</small>
        </div>
        <div className="journal-copy">
          <span className="eyebrow">CERITA DI BALIK RUANG</span>
          <h2>
            Ruang biasa.
            <br />
            Rasa luar
            <br />
            biasa.
          </h2>
          <p>
            Ide untuk sudut baca, ruang berkumpul,
            <br />
            dan tempat Anda menjadi diri sendiri.
          </p>
          <Link className="button light" href="/inspirasi">
            Masuk & terinspirasi
          </Link>
          <span className="journal-index">JURNAL RUANG — VOL. 01</span>
        </div>
      </section>
      <section className="studio-extras section">
        <article className="samples-feature">
          <div>
            <span className="eyebrow">KENALI DARI DEKAT</span>
            <h2>
              Warna layar?
              <br />
              Sentuh aslinya.
            </h2>
            <Link href="/produk/sampel" className="text-link">
              Eksplorasi sampel material
            </Link>
          </div>
          <div className="material-fan" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
        </article>
        <article className="gift-feature">
          <span className="eyebrow">SEDIKIT PERHATIAN, BANYAK KEMUNGKINAN</span>
          <h2>
            Beri ruang
            <br />
            untuk memilih.
          </h2>
          <div className="gift-art" aria-hidden="true">
            <span>lancar jaya.</span>
            <span>
              untuk ruang
              <br />
              yang baru.
            </span>
          </div>
          <Link href="/produk/hadiah" className="text-link">
            Temukan kartu hadiah
          </Link>
        </article>
      </section>
      <Testimonials />
      <section className="studio-closing">
        <span className="eyebrow">RUANG YANG TERUS BERTUMBUH</span>
        <h2>
          Dirancang untuk hari ini.
          <br />
          Dipikirkan untuk nanti.
        </h2>
        <div>
          <Link className="button outline" href="/keberlanjutan">
            Material & perawatan
          </Link>
          <Link className="button outline" href="/showroom">
            Kenali showroom
          </Link>
        </div>
      </section>
    </div>
  );
}
