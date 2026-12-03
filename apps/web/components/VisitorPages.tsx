"use client";
import Link from "next/link";
import { businessLocation } from "../../../packages/domain/location";
import { BusinessInfo } from "./Commerce";
import { useState } from "react";

const ideas = [
  {
    image: "/images/senada-concept.webp",
    title: "Sudut baca yang tertata.",
    label: "RAK BUKU",
    description:
      "Kelompokkan buku yang sering dibaca pada bagian yang mudah dijangkau. Sisakan beberapa ruang terbuka untuk benda kesayangan agar rak tidak terasa penuh.",
    tip: "Catat tinggi buku terbesar dan lebar dinding yang tersedia.",
    href: "/katalog?category=Rak%20buku",
    action: "Lihat pilihan rak buku",
  },
  {
    image: "/images/sela-concept.webp",
    title: "Penyimpanan tanpa memenuhi ruang.",
    label: "SIDEBOARD",
    description:
      "Gunakan penyimpanan rendah untuk menata barang sehari-hari. Bagian atasnya dapat menjadi tempat lampu, buku, atau dekorasi dengan jumlah secukupnya.",
    tip: "Perhatikan jalur berjalan dan ruang untuk membuka pintu furnitur.",
    href: "/katalog?category=Sideboard",
    action: "Lihat pilihan sideboard",
  },
  {
    image: "/images/temu-concept.webp",
    title: "Ruang keluarga yang nyaman.",
    label: "SOFA",
    description:
      "Mulai dari jumlah orang yang biasa duduk bersama. Padukan sofa dengan penyimpanan yang sesuai kebutuhan supaya barang mudah dirapikan setelah digunakan.",
    tip: "Ukur area duduk serta jarak ke meja dan furnitur di sekitarnya.",
    href: "/katalog?category=Sofa",
    action: "Lihat pilihan sofa",
  },
];
export default function VisitorPages({
  page,
}: {
  page: "inspirasi" | "showroom";
}) {
  const [copyStatus, setCopyStatus] = useState("");
  const address = businessLocation.address;
  if (page === "inspirasi")
    return (
      <div className="visitor-page">
        <section className="section visitor-heading">
          <span className="eyebrow">IDE RUANGAN</span>
          <h1>
            Temukan ide.
            <br />
            Sesuaikan dengan rumah Anda.
          </h1>
          <p>
            Tidak harus mengubah seluruh ruangan. Mulai dari satu sudut, barang
            yang perlu disimpan, atau tempat berkumpul yang ingin dibuat lebih
            nyaman.
          </p>
        </section>
        <section
          className="section visitor-ideas"
          aria-label="Ide penataan furnitur"
        >
          {ideas.map((idea) => (
            <article className="visitor-idea" key={idea.label}>
              <div className="visitor-image">
                <img
                  src={idea.image}
                  alt={"Ilustrasi konsep AI: " + idea.title}
                  width="1254"
                  height="1254"
                  loading="lazy"
                />
                <span>Ilustrasi konsep AI</span>
              </div>
              <div className="visitor-copy">
                <span className="eyebrow">{idea.label}</span>
                <h2>{idea.title}</h2>
                <p>{idea.description}</p>
                <p className="visitor-tip">
                  <strong>Sebelum memilih:</strong> {idea.tip}
                </p>
                <Link href={idea.href} className="button outline">
                  {idea.action}
                </Link>
              </div>
            </article>
          ))}
        </section>
        <section className="section visitor-feature">
          <div>
            <span className="eyebrow">KHUSUS KEBUTUHAN LEMARI</span>
            <h2>
              Mulai dari barang
              <br />
              yang ingin Anda simpan.
            </h2>
            <p>
              Butuh ruang gantungan, rak pakaian lipat, atau tempat menyimpan
              perlengkapan? Catat kebutuhan tersebut bersama ukuran ruang,
              bahan, warna, dan finishing yang Anda inginkan.
            </p>
            <Link href="/custom-order" className="button dark">
              Ceritakan kebutuhan lemari
            </Link>
          </div>
          <div className="visitor-checklist">
            <h3>Siapkan tiga hal ini</h3>
            <ol>
              <li>
                <strong>Ukuran ruang.</strong> Catat lebar, tinggi, dan
                kedalaman area yang tersedia.
              </li>
              <li>
                <strong>Kebutuhan penyimpanan.</strong> Sebutkan jenis barang
                dan pembagian ruang yang diinginkan.
              </li>
              <li>
                <strong>Tampilan pilihan.</strong> Jelaskan model, warna, dan
                finishing untuk dibahas dengan pengelola.
              </li>
            </ol>
            <p>
              Pengelola memeriksa spesifikasi sebelum menyusun penawaran.
              Pilihan pada website masih perlu dikonfirmasi.
            </p>
          </div>
        </section>
        <p className="section visitor-note">
          Gambar pada halaman ini adalah ilustrasi konsep AI untuk membantu
          mencari ide, bukan foto produk nyata atau dokumentasi proyek pelanggan
          Lancar Jaya.
        </p>
      </div>
    );
  return (
    <div className="visitor-page">
      <section className="section visitor-heading">
        <span className="eyebrow">LOKASI USAHA</span>
        <h1>
          Lancar Jaya.
          <br />
          Bertumbuh bersama keluarga.
        </h1>
        <p>
          Lancar Jaya adalah usaha furnitur keluarga yang dijalankan
          turun-temurun di Dusun Contoh, Desa Contoh, Pulau Bawean. Kenali lokasi usaha dan
          siapkan kebutuhan furnitur yang ingin Anda diskusikan.
        </p>
      </section>
      <section className="section visitor-map-section" aria-label="Peta lokasi Lancar Jaya">
        <div className="visitor-map-card">
          <div className="visitor-map-heading">
            <div>
              <span className="eyebrow">TEMUKAN KAMI</span>
              <h2>Kunjungi Lancar Jaya.</h2>
              <p>{address}</p>
            </div>
            <div className="inline-actions">
              <a className="button dark" href={businessLocation.directionsUrl} target="_blank" rel="noopener noreferrer">Petunjuk arah</a>
              <a className="button outline" href={businessLocation.mapsUrl} target="_blank" rel="noopener noreferrer">Buka Google Maps</a>
            </div>
          </div>
          <iframe
            title="Google Maps — lokasi mebel Lancar Jaya di Dusun Contoh"
            src={businessLocation.embedUrl}
            loading="lazy"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
          <p className="visitor-map-caption">Peta interaktif Google Maps. Anda dapat memperbesar peta atau membuka petunjuk arah untuk menuju lokasi.</p>
        </div>
      </section>
      <section className="section visitor-location">
        <div className="visitor-address">
          <span className="eyebrow">LANCAR JAYA</span>
          <h2>
            Dusun Contoh,
            <br />
            Pulau Bawean.
          </h2>
          <address>{address}</address>
          <button
            className="button outline"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(address);
                setCopyStatus("Alamat wilayah berhasil disalin.");
              } catch {
                setCopyStatus(
                  "Belum bisa menyalin otomatis. Silakan salin alamat yang tertulis di atas.",
                );
              }
            }}
          >
            Salin alamat wilayah
          </button>
          <p role="status" className="visitor-copy-status">
            {copyStatus}
          </p>
          <p className="visitor-note">
            Gunakan peta di atas untuk menemukan titik lokasi usaha. Konfirmasikan
            waktu kunjungan dengan pengelola sebelum datang.
          </p>
        </div>
        <div className="visitor-visit">
          <h2>Sebelum berkunjung.</h2>
          <p>
            Pastikan titik lokasi dan waktu yang disepakati dengan pengelola
            sebelum datang. Halaman ini belum menyediakan jadwal kunjungan atau
            pemesanan kunjungan.
          </p>
          <h3>Agar pembahasannya lebih mudah</h3>
          <ul>
            <li>Siapkan ukuran area tempat furnitur akan diletakkan.</li>
            <li>Catat model, bahan, warna, dan fungsi yang Anda butuhkan.</li>
            <li>
              Siapkan pertanyaan tentang spesifikasi, penawaran, serta waktu
              pengerjaan.
            </li>
          </ul>
          <Link href="/cara-pesan" className="text-link">
            Pelajari alur pesanan kustom
          </Link>
        </div>
      </section>
      <div className="section"><BusinessInfo /></div>
      <section className="section visitor-feature">
        <div>
          <span className="eyebrow">MULAI DARI RUMAH</span>
          <h2>
            Tuliskan kebutuhan Anda
            <br />
            terlebih dahulu.
          </h2>
          <p>
            Untuk kebutuhan lemari, formulir membantu merangkum spesifikasi
            supaya dapat ditinjau pengelola. Setiap revisi dan penawaran
            memiliki riwayat yang dapat dilihat kembali.
          </p>
          <div className="inline-actions">
            <Link href="/custom-order" className="button dark">
              Ajukan kebutuhan lemari
            </Link>
            <Link href="/katalog" className="button outline">
              Lihat produk
            </Link>
          </div>
        </div>
        <div>
          <h3>Sudah mengirim permintaan?</h3>
          <p>
            Lihat status pemeriksaan, baca penawaran, atau ajukan perubahan
            melalui halaman pesanan kustom.
          </p>
          <Link href="/pesanan-custom" className="button outline">
            Lihat pesanan kustom
          </Link>
          <p className="visitor-note">
            Website masih berupa prototipe. Pengajuan tersimpan pada sistem
            lokal dan tidak mengirim pesan otomatis ke kontak usaha.
          </p>
        </div>
      </section>
    </div>
  );
}
