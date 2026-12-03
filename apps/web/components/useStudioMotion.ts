"use client";
import { useEffect, useRef } from "react";

/** Motion enhances visible content; nothing depends on animation to be usable. */
export default function useStudioMotion() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let dispose = () => {};
    const setup = () => {
      dispose();
      if (preference.matches) return;
      const animations = new Set<Animation>();
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach(({ target, isIntersecting }) => {
            if (!isIntersecting) return;
            const animation = target.animate(
              [
                { opacity: 0, transform: "translateY(16px)" },
                { opacity: 1, transform: "translateY(0)" },
              ],
              { duration: 650, easing: "cubic-bezier(.22,1,.36,1)" },
            );
            animations.add(animation);
            animation.onfinish = () => animations.delete(animation);
            observer.unobserve(target);
          });
        },
        { threshold: 0, rootMargin: "0px 0px 40px 0px" },
      );
      element
        .querySelectorAll(
          ".intro-layout, .section-top, .studio-color-copy, .journal-copy, .studio-extras article, .studio-closing > h2",
        )
        .forEach((node) => {
          // Already-visible content must not dim again during hydration.
          if (node.getBoundingClientRect().top > window.innerHeight)
            observer.observe(node);
        });

      dispose = () => {
        observer.disconnect();
        animations.forEach((animation) => animation.cancel());
        animations.clear();
      };
    };
    setup();
    preference.addEventListener("change", setup);
    return () => {
      dispose();
      preference.removeEventListener("change", setup);
    };
  }, []);
  return root;
}
