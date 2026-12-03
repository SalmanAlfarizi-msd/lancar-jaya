import Link from "next/link";
export default function NotFound() {
  return (
    <main className="section narrow">
      <h1>Ruang ini belum ada.</h1>
      <p>Halaman yang Anda cari tidak ditemukan.</p>
      <Link className="button dark" href="/">
        Kembali ke beranda
      </Link>
    </main>
  );
}
