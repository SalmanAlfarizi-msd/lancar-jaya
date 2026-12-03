"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="section narrow">
      <h1>Halaman belum dapat dimuat.</h1>
      <p>
        Periksa koneksi ke server, lalu coba lagi. Desain tersimpan tetap
        tersedia.
      </p>
      <button className="button dark" onClick={reset}>
        Coba lagi
      </button>
    </main>
  );
}
