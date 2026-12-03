"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

export default function HomeLink({ children, className, onNavigate }: {
  children: ReactNode;
  className: string;
  onNavigate?: () => void;
}) {
  const link = useRef<HTMLAnchorElement>(null);
  const stopped = useRef(false);
  const [spinning, setSpinning] = useState(false);
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || reduced.matches) return;
      const rect = link.current?.getBoundingClientRect();
      if (!rect) return;
      const near = rect.width > 0 && rect.height > 0 &&
        event.clientX >= rect.left - 24 && event.clientX <= rect.right + 24 &&
        event.clientY >= rect.top - 24 && event.clientY <= rect.bottom + 24;
      if (!near) stopped.current = false;
      setSpinning(near && !stopped.current);
    };
    const clear = () => { stopped.current = false; setSpinning(false); };
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", clear);
    window.addEventListener("blur", clear);
    reduced.addEventListener("change", clear);
    return () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", clear);
      window.removeEventListener("blur", clear);
      reduced.removeEventListener("change", clear);
    };
  }, []);
  return <Link ref={link} href="/" className={className} data-spinning={spinning} aria-label="Lancar Jaya beranda" onClick={event => {
    stopped.current = true;
    setSpinning(false);
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    onNavigate?.();
    if (location.pathname === "/" && !location.search) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    }
  }}>{className.split(" ").includes("brand") ? <><i className="logo-rotor brand-monogram" aria-hidden="true" /><span className="brand-lockup"><strong>Lancar Jaya</strong><small>FURNITUR KUSTOM</small></span></> : <i className="logo-rotor">{children}</i>}</Link>;
}
