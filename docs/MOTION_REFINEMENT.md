# Penyempurnaan interaksi

Referensi yang ditinjau: https://linear.app/ (termasuk panel Product di browser), https://stripe.com/, dan https://www.apple.com/airpods-pro/. Referensi digunakan sebagai arah desain; timing dan implementasi di proyek ini dibuat sendiri, bukan salinan animasi atau aset situs sumber.

- `motion.css` menyatukan durasi respons, easing, feedback tombol, sorotan navigasi, dan transisi panel. Dimuat sesudah stylesheet lama agar aturan terakhir terpusat.
- `MotionAccents` memakai event delegation dan requestAnimationFrame untuk sorotan lokal. Tidak menggerakkan area klik dan tidak mengubah state bisnis. Listener dibersihkan saat unmount; reduced motion menonaktifkan pelacakan.
- Tombol utama memakai lapisan warna yang bergerak dari bawah dan panah dalam lingkaran. Tombol nonaktif tetap tidak merespons.
- Navigasi mempunyai satu penanda yang berpindah posisi. Kartu memakai zoom foto kecil dan durasi lebih panjang.
- Panel RoomStory tetap terpasang agar bisa menutup dengan halus; ketika tertutup menggunakan inert dan aria-hidden sehingga tidak dapat difokuskan.
- Pengaturan lama tetap berlaku: hero 3 detik, header mengikuti scroll, deretan produk berulang otomatis dengan jeda saat berinteraksi.

Validasi: 18 tes browser sebelumnya lolos; satu tes khusus motion tambahan lolos. TypeScript, ESLint, dan build produksi lolos. Screenshot: `docs/evidence/motion-cta-desktop.png`.

Kesan mewah merupakan keputusan visual, bukan metrik objektif. Pengujian memverifikasi fungsi, aksesibilitas dan konsistensi state; tidak mengklaim frame rate tertentu pada perangkat pengguna.
