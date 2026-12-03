# Studi rekaman dan revisi interaksi

Sumber: rekaman pengguna `2026-10-18 10-59-43.mp4`, durasi 2:48, 1280 × 720. Analisis menggunakan rangkaian frame dan frame pada waktu tertentu; bukan pengukuran event browser sumber. Rekaman tidak memperlihatkan indikator klik sehingga hover vs klik tidak selalu bisa dipastikan.

## Bukti visual

- 00:13–00:14: panel navigasi gelap memenuhi layar, latar hero kabur, Shop menjadi pil putih.
- 01:22–01:30: kursor berpindah dari navigasi menuju kategori; tautan aktif tetap putih dengan garis bawah. Panel tetap terbuka saat kategori dijelajahi.
- 01:32: kursor pada Community; panel sudah tertutup dan header kapsul putih kembali terlihat.
- 01:55: kartu di bawah kursor menampilkan foto interior, sementara kartu lain menunjukkan produk terisolasi. Perlu pasangan foto produk/interior yang sesuai untuk mengadaptasi ini secara akurat.
- 01:57–02:05: empat panel foto. Panel keempat awalnya lebar, kemudian panel pertama dan kedua melebar seiring perpindahan kursor; teks muncul dalam panel aktif. Ini adalah perubahan proporsi layout, bukan hanya zoom gambar.
- Dalam rangkaian scroll katalog, header tampil/hilang dan terdapat filter mengambang; pemicu dan ambang scroll belum terukur.

## Implementasi revisi ini

- Koleksi terbuka setelah hover mouse 180 ms; pointer keluar sebelum jeda membatalkan pembukaan. Klik dan keyboard tetap didukung.
- Menu tetap terbuka saat menjelajahi kategori. Gerakan mouse ke navigasi lain menutup panel tanpa berpindah halaman. Menggunakan pointer move agar perubahan posisi header saat muncul tidak langsung menutup menu.
- Tautan kategori menggunakan garis bawah putih saat hover.
- Bagian proses statis diganti empat panel foto. Desktop melebar horizontal dengan transisi 700 ms; hover, fokus, klik, panah kiri/kanan, Home/End memilih panel. Pada ponsel panel tersusun vertikal dan dapat diketuk. Reduced motion menonaktifkan transisi.
- Isi panel memakai konsep dan aset Lancar Jaya yang tersedia, bukan klaim manufaktur atau foto Tylko.

## Validasi dan batas

TypeScript, ESLint, dan build produksi lolos. Sebanyak 13 uji browser lama lolos; uji baru awalnya menemukan penutupan hover akibat perubahan posisi navigasi, diperbaiki dan uji ulang berhasil. Screenshot desktop dan mobile ditinjau langsung.

Belum disamakan dengan sumber: video hero sinematik, foto alternatif produk/interior lengkap, dan header responsif terhadap arah scroll. Revisi ini berfokus pada perilaku kursor yang teramati jelas, bukan klaim replika seluruh pengalaman Tylko.
