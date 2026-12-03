"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
const scenes = [
  {
    image: "/images/campaign-blue.webp",
    eyebrow: "WARNA BARU UNTUK CERITA ANDA",
    title: "Ruang yang berbeda.\nSepenuhnya Anda.",
    href: "/katalog",
    cta: "Temukan koleksi",
    position: "65% center",
  },
  {
    image: "/interior-concept.webp",
    eyebrow: "DARI SUDUT KECIL, JADI TEMPAT FAVORIT",
    title: "Lebih dari menyimpan.\nRuang untuk hidup.",
    href: "/produk/senada",
    cta: "Rancang rak Anda",
    position: "66% center",
  },
  {
    image: "/images/temu-concept.webp",
    eyebrow: "TEMU · KOLEKSI SOFA",
    title: "Duduk sebentar.\nBetah lebih lama.",
    href: "/produk/temu",
    cta: "Jelajahi sofa",
    position: "center 57%",
  },
];
const thesisScenes = [
  {
    ...scenes[1],
    eyebrow: "LANCAR JAYA · FURNITUR KUSTOM BAWEAN",
    title: "Ruang Anda.\nPilihan Anda.",
    href: "/custom-order",
    cta: "Ajukan lemari Anda",
  },
  {
    ...scenes[0],
    eyebrow: "MULAI DARI SPESIFIKASI",
    title: "Setiap ukuran,\nsetiap keinginan.",
    href: "/katalog",
    cta: "Lihat contoh lemari",
  },
  {
    ...scenes[1],
    image: "/images/sela-concept.webp",
    eyebrow: "TINJAU SEBELUM MENYEPAKATI",
    title: "Detail tercatat.\nPenawaran jelas.",
    href: "/cara-pesan",
    cta: "Lihat cara pesan",
  },
];
const defaultScenes = scenes;
export default function CampaignHero({ thesis = false }: { thesis?: boolean }) {
  const scenes = thesis ? thesisScenes : defaultScenes;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (paused || interacting || reduced) return;
    const timer = setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % scenes.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [paused, interacting, reduced]);
  return (
    <section
      className="cinema-hero"
      aria-label="Inspirasi Lancar Jaya"
      aria-roledescription="carousel"
      onMouseEnter={() => setInteracting(true)}
      onMouseLeave={() => setInteracting(false)}
      onFocusCapture={() => setInteracting(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setInteracting(false);
      }}
    >
      {scenes.map((s, i) => (
        <div
          className={`cinema-scene ${i === index ? "is-current" : ""}`}
          key={s.image}
          aria-hidden="true"
        >
          <img
            src={s.image}
            alt=""
            style={{ objectPosition: s.position }}
            fetchPriority={i === 0 ? "high" : "low"}
            loading={i === 0 ? "eager" : "lazy"}
          />
        </div>
      ))}
      <div className="cinema-shade" />
      {scenes.map((scene, sceneIndex) => (
        <div
          className={`cinema-copy ${sceneIndex === index ? "is-current" : ""}`}
          key={scene.image}
          aria-hidden={sceneIndex !== index}
          inert={sceneIndex !== index}
        >
          <span className="eyebrow">{scene.eyebrow}</span>
          <h1>
            {scene.title.split("\n").map((line, i) => (
              <span key={line}>
                {i > 0 && <br />}
                {line}
              </span>
            ))}
          </h1>
          <Link href={scene.href} className="button light">
            {scene.cta}
          </Link>
        </div>
      ))}
      <div className="cinema-controls">
        <span className="cinema-count">0{index + 1} / 03</span>
        {scenes.map((s, i) => (
          <button
            className="scene-dot"
            key={s.image}
            aria-label={`Tampilkan adegan ${i + 1}`}
            aria-pressed={i === index}
            onClick={() => {
              setIndex(i);
              setPaused(true);
            }}
          >
            <span />
          </button>
        ))}
        {!reduced && (
          <button
            className="scene-pause"
            aria-label={
              paused ? "Putar pergantian adegan" : "Jeda pergantian adegan"
            }
            onClick={() => setPaused((v) => !v)}
          >
            {paused ? "▷" : "Ⅱ"}
          </button>
        )}
      </div>
      <small className="cinema-credit">
        Visual konsep AI · koleksi inspirasi
      </small>
    </section>
  );
}
