# Penyesuaian website terhadap draf skripsi

## Koreksi pengguna — UI asli dipulihkan

UI studio asli dan seluruh fitur sebelumnya kembali aktif. Fitur skripsi merupakan tambahan: formulir di `/custom-order`, riwayat di `/pesanan-custom`, dan pemeriksaan biaya di `/admin/custom-orders`. Admin lama tetap di `/admin`. Konfigurator lemari membawa ukuran, warna, bahan, dan nama produk ke formulir pengajuan; tautan tersedia di menu koleksi, akun, dan footer. Katalog tidak lagi dibatasi hanya lemari. Kedua suite browser aktif.

Bagian di bawah mencatat implementasi perombakan sebelumnya; pernyataan tentang penggantian UI dan penonaktifan fitur telah dibatalkan oleh koreksi ini. Perhitungan, API, perlindungan biaya, dan riwayat versi tetap berlaku.


Tanggal implementasi: 19 Oktober 2026. Sumber: `Draf Pengajuan Judul Skripsi - Salman Alfarizi.docx`, revisi 15 Oktober 2026, yang diberikan pengguna. Dokumen sumber tidak diubah. Judul yang diajukan: **Rancang Bangun E-Commerce Custom Order Furniture Berbasis Web dengan Estimasi Biaya Job Order Costing**. Status persetujuan judul belum diketahui.

## Perubahan pada website

Alur utama sekarang mengikuti pelanggan → pengajuan spesifikasi lemari → pemeriksaan pengelola → penawaran → revisi atau persetujuan. Beranda, katalog, navigasi, profil usaha, dan CTA disesuaikan. Gaya visual, hero 3 detik, tombol interaktif, header mengikuti scroll, dan dukungan reduced motion tetap digunakan. Fokus katalog adalah contoh lemari; tidak menampilkan harga jual otomatis dari kalkulator demo lama.

Halaman operasional baru:

| Halaman | Fungsi |
|---|---|
| `/custom-order` | Mencatat nama contoh, model, ukuran dalam cm, bahan, warna, finishing, aksesori, catatan. |
| `/pesanan-custom` | Meninjau status, spesifikasi, harga penawaran, riwayat, mengajukan revisi, menyetujui versi aktif. |
| `/admin` | Login pengelola, pemeriksaan, input biaya bahan/tenaga kerja/overhead, simpan pemeriksaan, terbitkan penawaran. |
| `/cara-pesan` | Menjelaskan proses dan hubungan revisi dengan versi penawaran. |
| `/tentang` | Profil usaha sesuai draf: usaha keluarga di Contoh, Kecamatan Contoh, Bawean, Gresik; status penelitian. |

Halaman 3D, checkout, keranjang, gift card, showroom dan profesional dari demo sebelumnya tidak menjadi alur utama. URL lama menampilkan pengarahan ke alur baru. Kode dan endpoint lama dipertahankan untuk pengembangan, sehingga perubahan ini bukan audit penghapusan endpoint atau hardening produksi.

## Data dan hak akses

Jenis record `customOrder` menyimpan versi spesifikasi, alasan dan waktu perubahan, pemeriksaan internal, snapshot masukan biaya beserta hasilnya, penawaran pelanggan, dan keputusan persetujuan. Update memeriksa versi record agar tindakan atas data lama ditolak. Versi yang sudah disetujui dikunci. Revisi membuat versi baru tanpa menghapus penawaran lama.

API pengelola `admin/custom-orders` mensyaratkan role admin. API pelanggan `custom-orders` membatasi akses menurut pemilik sesi dan memakai proyeksi eksplisit; rincian biaya, catatan pemeriksaan, sumber biaya, dan reviewer tidak dikirim kepada pelanggan. Identitas masih sesi sandbox, bukan autentikasi pelanggan lintas perangkat. Sesi pelanggan harus dipertahankan saat meninjau pesanan.

Biaya aktual belum diisi: nilainya `null`, bukan nol. Sumber biaya memuat tanggal, satuan, dan penanda asumsi. Data contoh tidak diklaim berasal dari survei harga pasar atau biaya produksi Lancar Jaya.

## Perhitungan yang diterapkan

- Bahan langsung: jumlah kuantitas × harga satuan setiap bahan, dengan satuan kuantitas sama dengan satuan harga.
- Tenaga kerja langsung: total jam-orang × tarif per jam-orang.
- Tarif overhead: anggaran overhead ÷ rencana jam-orang dalam periode yang sama.
- Overhead pesanan: tarif overhead × jam-orang pesanan.
- Biaya produksi: bahan langsung + tenaga kerja langsung + overhead pesanan.
- Penawaran: biaya produksi + markup atas biaya.

Contoh tombol **Muat contoh draf**: kayu Rp1.800.000, papan lapis Rp400.000, finishing Rp250.000, aksesori Rp250.000, tenaga kerja Rp640.000, overhead Rp160.000. Total produksi Rp3.500.000 dan markup 25% menghasilkan Rp4.375.000. Angka belum dikaitkan dengan desain lemari tertentu.

Pembulatan menggunakan rupiah terdekat per baris bahan dan komponen tenaga kerja/overhead, kemudian markup dibulatkan dari total produksi. Tarif overhead tidak dibulatkan sebelum pembebanan. Nilai negatif, pembagi nol, sumber kosong, tanggal tidak valid, dan satuan tidak sesuai ditolak server. Markup tidak disebut laba bersih; penawaran belum mencakup ongkir, pemasangan, pajak, atau biaya di luar produksi.

## Cara mencoba

1. Buka `http://localhost:3000/custom-order`, gunakan nama contoh, isi spesifikasi, lalu kirim.
2. Buka Pesanan saya pada browser/sesi yang sama.
3. Gunakan profil browser terpisah untuk berperan sebagai pengelola. Buka `/admin` dan masukkan nilai `ADMIN_KEY` dari `.env` lokal. Jangan menampilkan kunci dalam skripsi atau screenshot.
4. Pada pesanan, muat contoh draf dan sesuaikan input. Isi hasil pemeriksaan internal dan catatan penawaran pelanggan, lalu simpan atau kirim penawaran.
5. Kembali ke sesi pelanggan, klik Perbarui daftar. Ajukan perubahan jika diperlukan; pengelola harus meninjau versi baru.
6. Setelah cocok, setujui penawaran versi aktif. Persetujuan adalah simulasi dan tidak memulai pembayaran/produksi.

## Pengujian

- TypeScript dan ESLint lulus setelah implementasi.
- Build produksi Next.js lulus setelah pemisahan modul API dan pembaruan antarmuka.
- Sepuluh tes domain/API/ledger/backup lulus, termasuk tiga tes baru Job Order Costing dan alur custom order.
- Dua skenario browser baru lulus: alur dua peran dengan revisi dan persetujuan; navigasi/responsiveness pada 390, 768, 1440 px dan audit axe formulir.
- Contoh manual draf, variasi jumlah bahan/jam kerja, pembulatan, input tidak valid, pembatasan pemilik, kerahasiaan biaya, konflik versi, dan penguncian persetujuan diperiksa.
- Screenshot hasil berada di `docs/evidence/thesis-*.png`; tampilan beranda desktop dan formulir mobile diperiksa secara visual.
- `tests/browser/thesis.spec.ts` menjadi suite browser aktif. `store.spec.ts` dipertahankan sebagai riwayat skenario antarmuka lama; hasil lamanya bukan verifikasi alur baru.

Pengujian ini bukan uji lapangan pengelola atau bukti ketepatan terhadap biaya nyata. Penyimpanan record diperiksa melalui API dan pemuatan ulang halaman; pemulihan seluruh data demo lama belum berhasil.

## Catatan database dan operasional

Saat pembaruan server, database lama `.data/lancar-jaya` gagal dibuka dengan pesan checkpoint tidak valid. Direktori tersebut tetap dipertahankan, tidak ditimpa atau dihapus. Database aktif versi skripsi dipisahkan ke `.data/lancar-jaya-thesis`; data demo lama belum dipulihkan atau dimigrasikan. `.env` lokal telah diarahkan ke database baru, dengan kunci pengelola acak yang tidak disertakan dalam dokumen.

Launcher memeriksa port sebelum membuka API agar tidak menjalankan dua proses pada direktori PGlite yang sama; port web ditetapkan 3000 dan API 4000. Jangan menjalankan utilitas backup langsung terhadap database yang masih dibuka API. Fitur penutupan database pada shutdown aplikasi ditambahkan; penghentian paksa proses tetap harus dihindari.

## Batas yang masih berlaku

Konfirmasi kebutuhan usaha, jenis/batas kustomisasi, periode dan komponen overhead nyata, harga, tarif kerja, kebijakan penawaran, serta evaluasi pengelola belum tersedia. Sistem memakai dasar overhead jam-orang sesuai simulasi draf, bukan seluruh kemungkinan dasar alokasi. Belum ada autentikasi pelanggan produksi, pembayaran, kurir, 3D pada alur utama, cut-list, atau akuntansi lengkap. DSR adalah kerangka penelitian yang diusulkan di draf, bukan kegiatan penelitian yang dinyatakan selesai oleh perubahan kode ini.
