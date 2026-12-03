"use client";
import { useEffect } from "react";

/** Decorative pointer feedback; hit targets and application state stay stationary. */
export default function MotionAccents() {
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let active: HTMLElement | null = null;
    let nav: HTMLElement | null = null;
    const clear = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      active?.style.removeProperty("--pointer-x");
      active?.style.removeProperty("--pointer-y");
      active = null;
      nav?.removeAttribute("data-tracking");
      nav = null;
    };
    const trackNavigation = (target: HTMLElement) => {
      const item = target.closest<HTMLElement>(
        ".desktop-nav > a, .desktop-nav > button, .explore-navigation > a, .explore-navigation > button",
      );
      const parent = item?.parentElement;
      if (!item || !parent) {
        nav?.removeAttribute("data-tracking");
        nav = null;
        return;
      }
      if (nav !== parent) nav?.removeAttribute("data-tracking");
      nav = parent;
      parent.style.setProperty("--nav-x", `${item.offsetLeft}px`);
      parent.style.setProperty("--nav-y", `${item.offsetTop}px`);
      parent.style.setProperty("--nav-width", `${item.offsetWidth}px`);
      parent.style.setProperty("--nav-height", `${item.offsetHeight}px`);
      parent.setAttribute("data-tracking", "true");
    };
    const move = (event: PointerEvent) => {
      if (
        media.matches ||
        event.pointerType !== "mouse" ||
        !(event.target instanceof HTMLElement)
      )
        return;
      trackNavigation(event.target);
      const next = event.target.closest<HTMLElement>(
        ".button:not(:disabled):not([aria-disabled=true]), .card-arrow, .explore-design-link",
      );
      if (next !== active) {
        active?.style.removeProperty("--pointer-x");
        active?.style.removeProperty("--pointer-y");
        active = next;
      }
      cancelAnimationFrame(frame);
      if (!next) return;
      const x = event.clientX,
        y = event.clientY;
      frame = requestAnimationFrame(() => {
        const bounds = next.getBoundingClientRect();
        next.style.setProperty("--pointer-x", `${x - bounds.left}px`);
        next.style.setProperty("--pointer-y", `${y - bounds.top}px`);
      });
    };
    const focus = (event: FocusEvent) => {
      if (!media.matches && event.target instanceof HTMLElement)
        trackNavigation(event.target);
    };
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("focusin", focus);
    document.addEventListener("pointerleave", clear);
    window.addEventListener("blur", clear);
    media.addEventListener("change", clear);
    return () => {
      clear();
      document.removeEventListener("pointermove", move);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("pointerleave", clear);
      window.removeEventListener("blur", clear);
      media.removeEventListener("change", clear);
    };
  }, []);
  return null;
}
