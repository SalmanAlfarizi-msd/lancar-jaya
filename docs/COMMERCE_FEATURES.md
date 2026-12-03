# Fitur perdagangan Lancar Jaya

Desain storefront dipertahankan. Dashboard operasional baru: /admin/usaha; perhitungan Job Order Costing tetap di /admin/custom-orders.

## Pengelola
- Produk asli: unggah JPG/PNG/WEBP maksimal 5 MB, bahan, deskripsi, estimasi, harga standar, stok, siap jual/kustom. Foto/harga/bahan diperlukan sebelum ditandai terverifikasi.
- Produk siap jual terverifikasi menggunakan harga standar server; konfigurasi berbeda perlu penawaran kustom. Checkout memeriksa harga dan stok, mengurangi stok secara atomik, dan idempotensi mencegah pengurangan ganda. Pembatalan stok belum otomatis; pengelola harus memperbarui stok setelah pembatalan dikonfirmasi.
- Rekening, DP, wilayah layanan, biaya pengiriman, pemasangan, jam kunjungan, Google Maps, kebijakan perubahan/kerusakan, foto bengkel dapat diisi belakangan. Tidak ada data rekening/kebijakan contoh yang dipublikasikan.
- Tagihan transfer manual terkunci sampai rekening terisi. Ongkir/pemasangan tambahan harus disepakati; untuk katalog, nilai dasar sudah termasuk biaya checkout yang lama.
- Verifikasi bukti transfer diterima/ditolak dengan catatan. Hanya pengelola berhak memverifikasi. Unggah bukti tidak otomatis melunasi pesanan.
- Tahap waiting → producing → ready → shipped → completed. DP diverifikasi sebelum produksi; pelunasan dan tujuan sebelum pengiriman/serah terima. Riwayat tindakan tercatat.

## Pelanggan
- Pembayaran/progres ada di pesanan katalog dan kustom yang disetujui.
- Unggah maksimal tiga bukti per pengajuan, total <=15 MB; JPG/PNG/WEBP/PDF. Hanya pemilik dan pengelola dapat mengunduh bukti.
- Pilihan kirim/ambil, nama/telepon/alamat, catatan kurir/resi dari pengelola.
- Profil dan hingga lima alamat tersimpan; alamat bisa dipilih pada checkout dan pengiriman kustom.
- Ganti kata sandi dengan verifikasi kata sandi lama; semua sesi dicabut setelah perubahan.
- Kode pemulihan acak sekali pakai dibuat dengan kata sandi lama, ditampilkan hanya saat dibuat, disimpan server dalam bentuk hash. Pemulihan mencabut semua sesi. Belum ada integrasi email; pelanggan perlu menyimpan kode sebelum kehilangan akses. Tidak ada reset oleh admin tanpa bukti kepemilikan.

## Batas sebelum operasional
Data produk asli, biaya JOC aktual, rekening, ketentuan DP, ongkir, kebijakan, jam dan Maps masih menunggu pemilik sesuai permintaan pengguna. Situs tetap prototipe lokal; belum payment gateway, layanan email, deployment produksi, atau bukti transaksi bank otomatis. Pesan WhatsApp tetap harus dikirim pelanggan. Validasi biaya aktual dan kebijakan oleh pemilik belum dilakukan.

## Verifikasi
Unit mencakup akses pemilik/admin, kunci tagihan, DP/pelunasan, tahap produksi berurutan, stok, checkout idempoten, alamat, recovery sekali pakai dan pencabutan sesi. Browser mencakup akun, pengaturan pengelola, alamat tersimpan, pesanan kustom dan lampiran. Tidak mengirim chat WhatsApp atau mentransfer uang selama pengujian.
