"use client";
import {
  Children,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";

export default function ProductRail({
  title,
  children,
  autoLoop = false,
}: {
  title: string;
  children: ReactNode;
  autoLoop?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const [offset, setOffset] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const interacting = useRef({ pointer: false, focus: false });
  const items = Children.toArray(children);
  const start = items.length ? offset % items.length : 0;
  const ordered = [...items.slice(start), ...items.slice(0, start)];
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el || !autoLoop || reduced || paused || items.length < 2) return;
    let visible = false,
      frame = 0,
      last = 0,
      fraction = 0;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(el);
    const tick = (now: number) => {
      const delta = last ? Math.min(now - last, 40) : 0;
      last = now;
      if (
        visible &&
        !document.hidden &&
        !interacting.current.pointer &&
        !interacting.current.focus &&
        el.scrollWidth > el.clientWidth + 1
      ) {
        fraction += delta * 0.038;
        const pixels = Math.floor(fraction);
        fraction -= pixels;
        const first = el.firstElementChild as HTMLElement | null;
        const step = first
          ? first.getBoundingClientRect().width +
            parseFloat(getComputedStyle(el).columnGap || "0")
          : 0;
        let next = el.scrollLeft + pixels;
        if (step > 0 && next >= step) {
          flushSync(() => setOffset((value) => value + 1));
          next -= step;
        }
        el.scrollLeft = next;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [autoLoop, reduced, paused, items.length]);
  const [edge, setEdge] = useState({ start: true, end: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () =>
      setEdge((previous) => {
        const start = el.scrollLeft < 5;
        const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 5;
        return previous.start === start && previous.end === end
          ? previous
          : { start, end };
      });
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [children]);
  const move = (direction: number) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({
      left:
        direction *
          (el.firstElementChild?.getBoundingClientRect().width ||
            el.clientWidth) +
        direction * 20,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  };
  return (
    <div
      className="rail-shell"
      onPointerEnter={() => {
        interacting.current.pointer = true;
      }}
      onPointerLeave={() => {
        interacting.current.pointer = false;
      }}
      onFocusCapture={() => {
        interacting.current.focus = true;
      }}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget))
          interacting.current.focus = false;
      }}
    >
      <div className="rail-controls" aria-label={`Navigasi ${title}`}>
        {autoLoop && !reduced && (
          <button
            className="rail-pause"
            aria-label={
              paused ? `Putar otomatis ${title}` : `Jeda otomatis ${title}`
            }
            aria-pressed={paused}
            onClick={() => setPaused((value) => !value)}
          >
            {paused ? "▷" : "Ⅱ"}
          </button>
        )}
        <button
          aria-label={`${title} sebelumnya`}
          aria-controls={id}
          disabled={edge.start}
          onClick={() => move(-1)}
        >
          ←
        </button>
        <button
          aria-label={`${title} berikutnya`}
          aria-controls={id}
          disabled={edge.end}
          onClick={() => move(1)}
        >
          →
        </button>
      </div>
      <div
        ref={ref}
        id={id}
        className={`product-rail ${autoLoop && !reduced ? "is-looping" : ""}`}
        role="region"
        aria-label={title}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
            e.preventDefault();
            move(e.key === "ArrowRight" ? 1 : -1);
          }
        }}
      >
        {autoLoop ? ordered : children}
      </div>
    </div>
  );
}
