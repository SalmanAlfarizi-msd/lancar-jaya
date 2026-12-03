"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";

export default function AccountMenu() {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) ref.current.open = false;
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && ref.current?.open) {
        ref.current.open = false;
        ref.current.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", closeOutside); document.removeEventListener("keydown", escape); };
  }, []);
  return <details className="account-menu" ref={ref}>
    <summary className="icon" aria-label="Menu akun">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 22v-3a8 8 0 0 1 16 0v3" /></svg>
    </summary>
    <div className="account-menu-panel" onClick={event => {
      if ((event.target as HTMLElement).closest("a") && ref.current) ref.current.open = false;
    }}>
      <div className="account-menu-cover">
        <span>RUANG PRIBADI ANDA</span>
        <strong>Rumah yang personal.<br />Dimulai dari Anda.</strong>
      </div>
      <div className="account-menu-content">
        <h2>Selamat datang.</h2>
        <p>Simpan desain favorit dan ikuti perjalanan pesanan Anda.</p>
        <Link className="account-menu-primary" href="/akun">Masuk ke akun</Link>
        <Link className="account-menu-secondary" href="/akun?mode=daftar">Daftar akun baru</Link>
        <span className="account-menu-footnote">Satu akun untuk setiap ide Anda.</span>
      </div>
    </div>
  </details>;
}
