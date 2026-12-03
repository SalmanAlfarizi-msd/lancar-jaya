"use client";
import Link from "next/link";
import { useState } from "react";
export default function RoomStory() {
  const [active, setActive] = useState(false);
  return (
    <section className="room-story section">
      <div className="section-top">
        <div>
          <span className="eyebrow">IDE YANG BISA ANDA BAWA PULANG</span>
          <h2>Satu ruang. Banyak kemungkinan.</h2>
        </div>
        <Link className="text-link" href="/inspirasi">
          Semua inspirasi
        </Link>
      </div>
      <div className="room-photo">
        <img
          src="/interior-concept.webp"
          alt="Konsep ruang baca dengan rak terakota dan kursi zaitun"
          width="1916"
          height="821"
          loading="lazy"
        />
        <button
          className="room-hotspot"
          aria-label="Lihat rak dalam inspirasi ini"
          aria-expanded={active}
          aria-controls="room-product"
          onClick={() => setActive((v) => !v)}
        >
          <span aria-hidden="true">+</span>
        </button>
        <div
          className={`room-product ${active ? "is-open" : ""}`}
          id="room-product"
          inert={!active}
          aria-hidden={!active}
        >
          <span className="eyebrow">TERINSPIRASI DARI RUANG INI</span>
          <h3>Rak Senada</h3>
          <p>Mulai dari bentuk ini, sesuaikan ukuran dan warnanya.</p>
          <Link href="/produk/senada">Buat rancangan serupa</Link>
        </div>
        <span className="room-caption">
          01 — Sudut untuk cerita Anda{" "}
          <small>Interior konsep AI, bukan proyek pelanggan</small>
        </span>
      </div>
    </section>
  );
}
