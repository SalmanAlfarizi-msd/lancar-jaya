# Menu dan pencarian layar penuh

18 Oktober 2026. Referensi visual: Screenshot (4).png dan Screenshot (5).png yang diberikan pengguna. Gambar diam menunjukkan state menu/search, bukan bukti durasi, easing atau trigger animasi Tylko.

Dialog kecil sebelumnya diganti ExploreOverlay: panel gelap memenuhi viewport, navigasi tetap di atas, lima kolom kategori/editorial pada desktop, drilldown pada ponsel, pencarian lebar, chip kategori dan rekomendasi produk dari data katalog. Tautan hanya memakai kategori dan produk yang tersedia di Lancar Jaya.

Transisi masuk 380 ms, konten 450–550 ms dengan jeda kolom 35 ms; keluar 220 ms. Semua ini keputusan implementasi Lancar Jaya, bukan pengukuran referensi. Reduced motion menonaktifkan transisi. Pencarian tetap debounce/cancel request dari Store. Native dialog menjaga focus trap; halaman latar dibuat inert dan aria-hidden setelah fokus pembuka disimpan. Escape/tombol tutup memulihkan scroll dan fokus. Mode menu/search bertukar dalam satu dialog.

Bukti: revision-04-menu-desktop.png, revision-04-search-desktop.png, revision-04-search-mobile.png di folder evidence. Pengujian baru memeriksa lebar panel, menu → search → menu, autofocus, empty-query disabled, hasil pencarian, clear, body scroll lock, pemulihan fokus, axe menu dan ukuran mobile. Pemeriksaan dialog/search yang sudah ada tetap dipertahankan.
