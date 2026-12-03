"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { api } from "./store-api";
import { Recovery } from "./Commerce";

export default function AccountAccess() {
  const params = useSearchParams();
  const register = params.get("mode") === "daftar";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [visible, setVisible] = useState(false);
  return <div className="account-access">
    <div className="inline-actions" aria-label="Pilihan akun">
      <Link className={`button ${register ? "outline" : "dark"}`} href="/akun" aria-current={!register ? "page" : undefined}>Masuk</Link>
      <Link className={`button ${register ? "dark" : "outline"}`} href="/akun?mode=daftar" aria-current={register ? "page" : undefined}>Daftar</Link>
    </div>
    <h2>{register ? "Buat akun Anda." : "Selamat datang kembali."}</h2>
    <p>Simpan desain dan pantau pesanan Anda dalam satu akun.</p>
    <form key={String(register)} onSubmit={async event => {
      event.preventDefault(); setError(""); setBusy(true);
      const fields = new FormData(event.currentTarget);
      if (register && fields.get("password") !== fields.get("confirmation")) {
        setError("Konfirmasi kata sandi belum cocok."); setBusy(false); return;
      }
      try {
        await api(register ? "auth/register" : "auth/login", "POST", Object.fromEntries(fields));
        location.assign("/akun");
      } catch (e) { setError((e as Error).message); setBusy(false); }
    }}>
      {register && <label>Nama lengkap<input name="name" autoComplete="name" minLength={2} maxLength={100} required /></label>}
      <label>Email<input name="email" type="email" autoComplete="email" maxLength={200} required /></label>
      <label>Kata sandi<input name="password" type={visible ? "text" : "password"} autoComplete={register ? "new-password" : "current-password"} minLength={8} maxLength={128} required /></label>
      <button className="text-link" type="button" aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? "Sembunyikan" : "Tampilkan"} kata sandi</button>
      {register && <><p className="muted">Gunakan minimal 8 karakter.</p><label>Ulangi kata sandi<input name="confirmation" type={visible ? "text" : "password"} autoComplete="new-password" minLength={8} maxLength={128} required /></label></>}
      {error && <p role="alert">{error}</p>}
      <button className="button dark" type="submit" disabled={busy}>{busy ? "Memproses…" : register ? "Buat akun" : "Masuk"}</button>
    </form>
    {!register && <Recovery />}
  </div>;
}
