# Acuan skripsi website Lancar Jaya

> Status 19 Oktober 2026: dokumen ini merupakan acuan historis sebelum draf pengguna diterima. Judul/fokus di bawah telah digantikan oleh draf pengajuan pengguna: **Rancang Bangun E-Commerce Custom Order Furniture Berbasis Web dengan Estimasi Biaya Job Order Costing**. Lihat [penyesuaian implementasi](THESIS_ALIGNMENT.md). Rujukan 3D dan checkout pada dokumen lama bukan cakupan alur utama versi skripsi.

Disusun 19 Oktober 2026 berdasarkan implementasi dan dokumentasi proyek yang tersedia. Dokumen ini merupakan acuan awal, bukan naskah skripsi final atau hasil penelitian lapangan. Nama usaha Lancar Jaya dan penggunaan website untuk skripsi telah dikonfirmasi pengguna; judul resmi, metode penelitian, dan profil usaha belum tersedia.

## 1. Judul dan fokus sementara

**Rancang Bangun Website Penjualan Furniture dengan Fitur Kustomisasi Produk pada Lancar Jaya.**

Judul ini masih usulan untuk disesuaikan dengan arahan pembimbing. Objek perangkat lunaknya adalah prototipe fungsional website penjualan furniture: pengguna menelusuri katalog, menyesuaikan rancangan produk, melihat estimasi harga, menyimpan desain, dan menjalankan simulasi pemesanan. Antarmuka interaktif mendukung alur tersebut.

Tylko menjadi referensi pengalaman antarmuka. Identitas website adalah Lancar Jaya dan tidak berafiliasi dengan Tylko. Kategori dan nama produk pada katalog saat ini merupakan data demonstrasi, bukan bukti bahwa Lancar Jaya memproduksi seluruh produk tersebut.

## 2. Dasar latar belakang yang dapat digunakan

Website ini menggabungkan penyajian informasi produk, pemilihan ukuran dan tampilan, estimasi harga, serta pemesanan dalam satu alur. Implementasi tersebut dapat menjadi objek penelitian pengembangan sistem dan evaluasi penggunaan.

Latar belakang usaha harus dilengkapi melalui pengumpulan data. Belum ada bukti bahwa Lancar Jaya saat ini memakai pencatatan manual, mengalami kesalahan pesanan, memiliki jangkauan pemasaran terbatas, atau mengalami penurunan penjualan. Pernyataan tersebut tidak boleh dimasukkan sebagai fakta tanpa sumber dari usaha. Peningkatan penjualan, efisiensi, dan kepuasan pengguna juga belum diukur.

## 3. Rumusan masalah dan tujuan sementara

| Rumusan masalah yang diusulkan | Tujuan pengembangan/evaluasi |
|---|---|
| Bagaimana membangun website yang menghubungkan katalog, kustomisasi, estimasi harga, dan pemesanan furniture? | Menghasilkan prototipe dengan alur tersebut yang dapat dijalankan dan diuji. |
| Bagaimana menerapkan validasi konfigurasi produk dan menjaga kesesuaian rancangan dengan data pesanan? | Menerapkan aturan konfigurasi, perhitungan harga di server, dan snapshot rancangan dalam pemesanan. |
| Apakah fungsi utama bekerja sesuai skenario dan dapat digunakan oleh calon pengguna? | Melaksanakan pengujian fungsional serta evaluasi pengguna yang direncanakan bersama pembimbing. |

## 4. Batasan penelitian yang sesuai kondisi saat ini

- Website dijalankan secara lokal sebagai sandbox; belum menjadi toko produksi yang diluncurkan kepada publik.
- Data katalog, harga, ukuran, material, dan aturan kustomisasi menggunakan data demo. Kelayakan produksi belum divalidasi oleh usaha.
- Visualisasi produk menggunakan diagram 2D dan geometri 3D prosedural. Foto konsep AI diberi keterangan dan bukan dokumentasi pesanan pelanggan.
- Checkout dan status pembayaran adalah simulasi; tidak memproses uang sungguhan atau terintegrasi dengan penyedia pembayaran langsung.
- Identitas pengguna memakai sesi lokal. Profil akun belum menyediakan autentikasi email terverifikasi dan akses akun lintas perangkat.
- Fokus utama: katalog, kustomisasi, estimasi harga, penyimpanan desain, keranjang, pemesanan demo, dan pengelolaan dasar oleh admin.
- Inspirasi, showroom, program profesional, sampel, kupon, kartu hadiah, dan newsletter merupakan fitur pendukung dengan keterbatasan masing-masing. Keberadaan halaman tidak berarti layanan operasionalnya sudah tersedia.
- Penelitian tidak mengklaim peningkatan penjualan, keamanan produksi, atau kepuasan pengguna sebelum ada pengukuran yang sesuai.

## 5. Pemetaan fitur dan bukti implementasi

| Bagian | Kondisi yang tersedia | Batas penting |
|---|---|---|
| Katalog | Pencarian, kategori, filter, pengurutan harga, jumlah hasil, dan parameter URL | Katalog usaha asli belum dikonfirmasi. |
| Kustomisasi | Pengubahan dimensi, warna/material dan pengaturan produk yang didukung; validasi konfigurasi | Aturan demo, bukan spesifikasi manufaktur yang telah disetujui. |
| Visualisasi | Diagram 2D, preview 3D, orbit/zoom, dan fallback 2D | Tidak setara model teknik atau model fotorealistis produk asli. |
| Estimasi harga | Perhitungan server, nilai rupiah integer, quote dengan masa berlaku, snapshot | Buku harga dan biaya usaha nyata belum tersedia. |
| Desain dan favorit | Penyimpanan/pemulihan desain, berbagi konfigurasi, dan favorit | Kepemilikan berbasis sesi; akses lintas perangkat belum tersedia. |
| Keranjang dan pesanan | Kuantitas, penghapusan, checkout, snapshot pesanan, status pembayaran sandbox | Tidak ada pembayaran uang nyata dan pengiriman operasional. |
| Admin | Pengelolaan dasar katalog/CMS, pesanan, tiket, aplikasi profesional, dan audit | Bukan sistem lengkap operasional pabrik atau manajemen stok. |
| Antarmuka | Navigasi aktif sesuai halaman, menu koleksi, dropdown pengurutan, slideshow, rail produk, dan interaksi tombol | Animasi yang halus secara visual belum membuktikan peningkatan usability atau performa pada semua perangkat. |

Sumber rinci: [matriks implementasi](../IMPLEMENTATION_MATRIX.md), [register kebutuhan](../REQUIREMENT_REGISTER.md), [README](../README.md), dan [hasil verifikasi](../VERIFICATION.md). Matriks memiliki baseline serta pembaruan bertanggal; jangan menggunakan tabel baseline sendirian untuk menyimpulkan kondisi UI terbaru.

## 6. Aktor dan alur demonstrasi

**Pengunjung/pengguna sesi** menelusuri produk, memilih konfigurasi, melihat estimasi, menyimpan desain, memakai keranjang, dan membuat pesanan demo. **Admin** mengelola data yang didukung melalui akses admin. Penyedia pembayaran nyata bukan aktor terintegrasi dalam versi ini.

Alur utama untuk demonstrasi:

1. Buka katalog dan pilih kategori produk.
2. Gunakan pencarian atau pengurutan untuk menemukan rancangan.
3. Buka produk, ubah ukuran dan warna/material yang didukung.
4. Amati perubahan preview dan estimasi harga; coba konfigurasi tidak valid untuk memeriksa penolakannya.
5. Simpan desain, lalu masukkan konfigurasi ke keranjang.
6. Periksa rincian konfigurasi, kuantitas, dan total sebelum checkout.
7. Gunakan data sintetis untuk membuat pesanan, lalu jalankan skenario pembayaran sandbox.
8. Periksa status dan snapshot pesanan, kemudian demonstrasikan pengelolaan admin yang relevan.

## 7. Arsitektur yang harus dijelaskan dalam laporan

Antarmuka menggunakan Next.js/React pada `apps/web`. API menggunakan NestJS pada `apps/api`. Aturan konfigurasi dan harga terdapat pada `packages/domain`. Data persisten lokal menggunakan PGlite, mesin PostgreSQL berbasis WASM. Versi dependency tercatat dalam [TECH_VERSIONS.md](../TECH_VERSIONS.md) dan berkas package/lockfile.

Skema fisik saat ini dalam `apps/api/db.ts` terdiri atas tabel `records`, `sessions`, `events`, `idempotency`, dan `migrations`. Berbagai jenis data bisnis disimpan sebagai record dengan penanda `kind` dan payload JSONB. Model konseptual produk–desain–keranjang–pesanan boleh dibuat untuk menjelaskan domain, tetapi harus dibedakan dari skema fisik tersebut. Jangan menyebut semua entitas memiliki tabel relasional terpisah atau foreign key jika belum diterapkan.

## 8. Pengujian dan rencana evaluasi

Proyek memiliki tes domain, API, ledger, backup, dan browser pada folder `tests`. Hasil pemeriksaan teknis sebelumnya tercatat dalam [VERIFICATION.md](../VERIFICATION.md) serta dokumen revisi UI. Hasil itu bukan hasil kuesioner, wawancara, atau uji penerimaan dari pihak usaha. Penyusunan dokumen ini tidak menjalankan ulang seluruh pengujian aplikasi.

Skenario yang disarankan untuk tabel pengujian skripsi:

| Skenario | Hasil yang diharapkan |
|---|---|
| Filter/pencarian dan pemuatan ulang halaman | Hasil dan parameter URL sesuai pilihan. |
| Urutkan harga terendah/tertinggi | Produk mengikuti urutan harga yang dipilih. |
| Navigasi ke inspirasi/katalog/showroom/profesional | Penanda menu aktif sesuai halaman. |
| Konfigurasi dimensi dan material valid/tidak valid | Konfigurasi valid diterima; konfigurasi melanggar aturan ditolak. |
| Simpan dan pulihkan desain | Parameter rancangan tetap sama dalam sesi yang didukung. |
| Keranjang hingga pesanan | Rincian konfigurasi dan harga konsisten dengan snapshot yang digunakan. |
| Pembayaran sandbox berulang | Event duplikat tidak menggandakan perubahan transaksi. |
| Akses data milik sesi lain | Akses yang tidak berhak ditolak. |
| Preview 3D tidak tersedia | Diagram 2D tetap dapat digunakan. |
| Keyboard, ukuran layar, dan reduced motion | Kontrol dapat digunakan pada kondisi yang diuji. |

Saat pengujian untuk laporan dilakukan, catat tanggal, versi aplikasi, lingkungan, langkah, data masukan, hasil aktual, status lulus/gagal, dan bukti. Evaluasi pengguna dapat mengamati keberhasilan tugas, waktu penyelesaian, kesalahan, dan masukan peserta. Metode, instrumen, jumlah serta kriteria peserta harus ditetapkan bersama pembimbing sebelum pengumpulan data. Jangan mengisi skor atau hasil evaluasi sebelum kegiatan tersebut dilakukan.

## 9. Susunan pembahasan yang dapat disiapkan

- **Bab I:** konteks usaha yang terverifikasi, masalah penelitian, tujuan, manfaat yang diharapkan, dan batasan.
- **Bab II:** teori serta penelitian terkait penjualan berbasis web, kustomisasi produk, visualisasi, dan pengujian; gunakan sumber akademik yang benar-benar dibaca dan dikutip.
- **Bab III:** metode yang disetujui, pengumpulan kebutuhan, rancangan alur/antarmuka/data, serta rancangan evaluasi. Riwayat revisi UI tidak otomatis membuktikan metode penelitian tertentu sudah dilaksanakan.
- **Bab IV:** implementasi aktual, contoh alur, hasil pengujian yang dicatat, hasil evaluasi pengguna jika sudah dilakukan, serta keterbatasan.
- **Bab V:** kesimpulan yang menjawab rumusan masalah berdasarkan hasil, disertai saran pengembangan.

## 10. Informasi yang masih perlu dilengkapi

Judul dan format resmi kampus; profil dan izin penggunaan nama usaha; proses penjualan saat ini; jenis produk yang benar-benar dibuat/dijual; kebutuhan pemilik; harga, material, ukuran dan aturan produksi; kebijakan pengiriman/pemesanan; metode penelitian yang disetujui; serta data peserta dan hasil pengujian lapangan.

Sampai data tersebut tersedia, gunakan istilah **prototipe fungsional dengan data demo dan pembayaran simulasi** saat menjelaskan hasil website. Dokumen ini menjadi dasar penyelarasan skripsi, tanpa mengubah data yang belum dikonfirmasi menjadi fakta usaha.
