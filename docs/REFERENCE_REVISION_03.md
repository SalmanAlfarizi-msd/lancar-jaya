# Audit referensi dan revisi 03

18 Oktober 2026. Referensi: https://tylko.com/de-at. Halaman dibaca melalui web dan ditinjau langsung di browser. Challenge verifikasi awal selesai otomatis; tidak ada CAPTCHA yang diisi atau pengamanan yang dilewati.

## Bukti dan batas observasi

- [O] Hero menampilkan media bergerak, teks putih di kiri bawah, kontrol pause/mute, header kapsul dan area foto yang dominan. Screenshot diam tidak membuktikan durasi atau easing.
- [T] Menu mobile dibuka, kategori Produk dibuka, daftar kelompok dan tautannya diperiksa.
- [O] Desktop diperiksa pada viewport 1440 × 900: header, editorial bergambar dan rail produk dengan panah. Bagian keluarga furniture dan urutan konten dibaca pada halaman.
- [T] Salah satu sideboard dibuka dari beranda: `/de-at/mobel/sideboard/1933628,w,grosses-pflaumenlila-sideboard-316x98x45cm`. Renderer selesai dimuat lalu panel, tombol ukuran/zoom, swatch dan galeri diamati.
- [U] Tidak melakukan login, add-to-cart, pembayaran, menguji semua warna, atau mengukur frame timing animasi Tylko. Screenshot awal PDP saat loading tidak digunakan sebagai ukuran/lead time final.

## Perbaikan konkret

| Area | Kekurangan sebelumnya | Implementasi revisi |
|---|---|---|
| Hero | Judul sangat besar, foto statis dengan wash terang | Foto memenuhi area, judul lebih terkendali di kiri bawah, tiga adegan dan crossfade, kontrol adegan/jeda |
| Irama halaman | Dominasi blok teks dan warna solid | Intro ringkas, keluarga furniture bergambar, rail produk, editorial interior, warna netral |
| Katalog di home | Grid tiga kartu | Rail scroll-snap, swipe native, panah disabled di ujung, tombol keyboard kiri/kanan |
| Kartu produk | Foto tunggal dan satu dot dekoratif | Pilihan warna independen, foto/diagram eksplisit, pilihan dibawa ke URL konfigurator |
| Riwayat | Tautan teks | Rail bergambar dengan ukuran kartu konsisten |
| Inspirasi | Hanya gambar/link umum | Hotspot membuka kartu rak dan link membuat rancangan serupa |
| Menu | Daftar tunggal tanpa visual | Panel dua kolom, kartu editorial dan layanan; drilldown mobile tetap tersedia |
| PDP | Diagram dengan panel lebar | Rasio preview/panel diperbaiki, galeri foto konsep/rancangan aktif; perubahan opsi otomatis kembali ke rancangan |
| 3D | Bentuk melayang tanpa lantai/bayangan | Lantai netral, shadow map dan tone mapping; fallback tetap tersedia |

## Yang tidak disamakan dengan referensi

Hero adalah slideshow gambar asli proyek, bukan video. Tidak ada tombol mute palsu. Foto AI dilabeli konsep; variasi warna menggunakan diagram parametrik, bukan foto palsu. Model 3D masih prosedural, belum model manufaktur fotorealistis. Data bisnis, testimoni, SLA, alamat showroom, autentikasi produksi dan pembayaran live tidak dikarang; batasan pada IMPLEMENTATION_MATRIX tetap berlaku. Home belum seluruhnya dikelola CMS. Tidak ada klaim telah menyamai semua fitur atau animasi Tylko.

## Verifikasi

Tes browser ditambah untuk rail keyboard, hotspot, warna kartu → URL → konfigurator, dan galeri tanpa menghapus pilihan. Tes hero diperbarui untuk pemilihan adegan serta reduced motion. Screenshot `evidence/revision-03-hero-{width}.png` dibuat pada lima lebar layar. Hasil akhir pengujian dicatat setelah seluruh pemeriksaan selesai.

Hasil final: 12 dari 12 pengujian browser lulus dalam 47,2 detik. TypeScript, ESLint, dan build produksi lulus. Satu run sebelumnya mengalami navigasi aborted saat edit/HMR berlangsung; run final setelah edit selesai lulus pada seluruh lebar. Server lokal tetap berjalan sesuai permintaan pengguna.
