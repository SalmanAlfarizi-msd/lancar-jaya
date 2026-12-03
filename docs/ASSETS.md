# Provenance aset

## Revisi visual 02 — 18 Oktober 2026

Empat visual original dibuat menggunakan imagegen bawaan, lalu dikonversi ke WebP untuk situs. PNG sumber disimpan berdampingan di `apps/web/public/images/`.

- `campaign-blue.webp`: interior editorial lebar, rak biru kobalt, kursi mustard, meja merah, cahaya alami, ruang kosong untuk judul di kiri.
- `senada-concept.webp`: rak terbuka merah terakota 4 × 4, komposisi studio dengan buku dan keramik.
- `sela-concept.webp`: sideboard hijau olive 4 × 2 dengan piringan hitam, vas biru dan buku merah.
- `temu-concept.webp`: sofa dua dudukan bertekstur krem, ruangan lavender, dekorasi oranye dan biru.

Semua prompt meminta tanpa teks, logo, atau watermark. Visual ini merupakan konsep AI, bukan dokumentasi produk yang telah diproduksi. Label konsep ditampilkan pada situs. Identitas Lancar Jaya dan komposisi dibuat sendiri; tidak mengambil aset merek Tylko.

## Interior konsep

File: `apps/web/public/interior-concept.png` (hasil tool bawaan) dan `interior-concept.webp` (konversi format untuk web, kualitas 86). Dibuat 2026-10-17 dengan imagegen bawaan, bukan CLI. Tidak memakai foto/identitas Tylko.

Prompt final:

> Use case: photorealistic-natural. Asset: wide website hero for Indonesian custom furniture studio Lancar Jaya. Create an editorial architectural interior photograph, warm minimal Indonesian contemporary living room, large terracotta red modular open shelving unit along right wall with books and ceramic objects, olive lounge chair, travertine low coffee table, beige rug, warm off-white plaster walls, light wood floor, sunlight from tall window on left casts beautiful shadows. Sophisticated lived-in tasteful design magazine aesthetic, natural textures, wide cinematic horizontal composition, large calm darker negative space on left suitable for white headline overlay, furniture and room visible on right. No people, no text, no logos, no watermarks. This is concept imagery not an actual commercial product photo.

Gambar dilabeli ilustrasi konsep AI di produk situs. Tidak boleh dipresentasikan sebagai hasil proyek atau foto furniture Lancar Jaya yang sudah diproduksi.

## Font

DM Sans 400/500/600/700 dari Google Fonts CSS API, diunduh dari `fonts.gstatic.com/s/dmsans/v17/`. File lokal pada `apps/web/public/fonts`. Lisensi: [SIL OFL sumber Google Fonts](https://github.com/google/fonts/blob/main/ofl/dmsans/OFL.txt), disalin utuh ke folder font. Ini pengganti Messina, bukan font referensi yang diklaim identik.

## Diagram, ikon, 3D

SVG produk, favicon, dan ikon dibuat di kode proyek. Mesh Three.js berasal dari canonical configuration. Belum berupa model manufaktur, tekstur PBR, atau foto katalog usaha. Tidak ada video hero karena aset video usaha belum diberikan; gambar poster statis dipakai tanpa tombol pause/mute palsu.
