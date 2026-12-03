"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const stories = [
  {
    title: "Bentuk pilihan Anda.",
    text: "Mulai dari rak terbuka, sideboard, atau sofa. Temukan bentuk yang cocok untuk keseharian Anda.",
    image: "/images/sela-concept.webp",
    href: "/katalog",
    action: "Temukan bentuknya",
  },
  {
    title: "Ukuran yang pas.",
    text: "Sesuaikan ukuran dan susunan kompartemen. Jelajahi rancangan Anda dari berbagai sisi dalam konfigurator.",
    image: "/images/senada-concept.webp",
    href: "/produk/senada",
    action: "Coba merancang",
  },
  {
    title: "Warna yang personal.",
    text: "Hangat, tenang, atau berani. Lihat pilihan warna dan kenali material sebelum menentukan pilihan.",
    image: "/images/campaign-blue.webp",
    href: "/produk/sampel",
    action: "Jelajahi material",
  },
  {
    title: "Ruang untuk hidup.",
    text: "Sudut membaca, tempat berkumpul, dan ruang untuk cerita berikutnya. Temukan inspirasi untuk rumah Anda.",
    image: "/images/temu-concept.webp",
    href: "/inspirasi",
    action: "Lihat inspirasi",
  },
];

export default function DesignStories() {
  const [active, setActive] = useState(3);
  const intent = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelIntent = () => {
    if (intent.current) clearTimeout(intent.current);
  };
  const select = (index: number) => {
    cancelIntent();
    setActive(index);
  };
  useEffect(() => () => cancelIntent(), []);
  return (
    <section
      className="design-stories section"
      aria-labelledby="design-stories-title"
    >
      <span className="eyebrow">RUANG ANDA, CARA ANDA</span>
      <h2 id="design-stories-title">
        Satu ide.
        <br />
        Banyak kemungkinan.
      </h2>
      <div className="design-panels">
        {stories.map((story, i) => (
          <article
            key={story.title}
            className={`design-panel ${active === i ? "is-active" : ""}`}
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse" || active === i || intent.current)
                return;
              intent.current = setTimeout(() => {
                intent.current = null;
                setActive(i);
              }, 100);
            }}
            onPointerLeave={() => {
              cancelIntent();
              intent.current = null;
            }}
            onFocus={() => select(i)}
          >
            <img src={story.image} alt="" loading="lazy" />
            <button
              className="design-panel-trigger"
              aria-label={`Jelajahi ${story.title}`}
              aria-expanded={active === i}
              aria-controls={`design-story-${i}`}
              onClick={() => select(i)}
              onKeyDown={(e) => {
                const next =
                  e.key === "ArrowRight"
                    ? (i + 1) % stories.length
                    : e.key === "ArrowLeft"
                      ? (i + stories.length - 1) % stories.length
                      : e.key === "Home"
                        ? 0
                        : e.key === "End"
                          ? stories.length - 1
                          : null;
                if (next !== null) {
                  e.preventDefault();
                  const buttons = e.currentTarget
                    .closest(".design-panels")
                    ?.querySelectorAll<HTMLButtonElement>(
                      ".design-panel-trigger",
                    );
                  buttons?.[next].focus();
                }
              }}
            >
              <span>0{i + 1}</span>
            </button>
            <div
              id={`design-story-${i}`}
              className="design-panel-copy"
              inert={active !== i}
              aria-hidden={active !== i}
            >
              <h3>{story.title}</h3>
              <p>{story.text}</p>
              <Link href={story.href}>{story.action}</Link>
            </div>
          </article>
        ))}
      </div>
      <p className="collection-note">Visual konsep AI untuk inspirasi ruang.</p>
    </section>
  );
}
