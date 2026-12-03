"use client";
import { useEffect, useId, useRef, useState } from "react";

const options = [
  {
    value: "relevance",
    label: "Relevansi",
    detail: "Pilihan yang paling sesuai",
  },
  {
    value: "price-up",
    label: "Harga terendah",
    detail: "Dari harga kecil ke besar",
  },
  {
    value: "price-down",
    label: "Harga tertinggi",
    detail: "Dari harga besar ke kecil",
  },
];

export default function CatalogSort({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const selected = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  useEffect(() => {
    if (!open) return;
    items.current[selected]?.focus({ preventScroll: true });
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, selected]);
  const close = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };
  return (
    <div
      ref={root}
      className="catalog-sort"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={trigger}
        className="catalog-sort-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`Urutkan: ${options[selected].label}`}
        onClick={() => setOpen((state) => !state)}
        onKeyDown={(event) => {
          if (["ArrowDown", "ArrowUp"].includes(event.key)) {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span>
          <small>Urutkan</small>
          <strong>{options[selected].label}</strong>
        </span>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="m5 8 5 5 5-5" />
        </svg>
      </button>
      <div
        id={id}
        role="menu"
        aria-label="Urutkan produk"
        className={`catalog-sort-menu ${open ? "is-open" : ""}`}
        inert={!open}
        aria-hidden={!open}
      >
        {options.map((option, index) => (
          <button
            key={option.value}
            ref={(el) => {
              items.current[index] = el;
            }}
            role="menuitemradio"
            aria-checked={selected === index}
            tabIndex={-1}
            onClick={() => {
              close();
              onChange(option.value);
            }}
            onKeyDown={(event) => {
              let next = index;
              if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                close();
                return;
              }
              if (event.key === "ArrowDown")
                next = (index + 1) % options.length;
              else if (event.key === "ArrowUp")
                next = (index + options.length - 1) % options.length;
              else if (event.key === "Home") next = 0;
              else if (event.key === "End") next = options.length - 1;
              else return;
              event.preventDefault();
              items.current[next]?.focus();
            }}
          >
            <span>
              <strong>{option.label}</strong>
              <small>{option.detail}</small>
            </span>
            <span className="sort-check" aria-hidden="true">
              {selected === index ? "✓" : ""}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
