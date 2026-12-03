# Pemetaan PRD Lancar Jaya — 23 Oktober 2026

Sumber: PRD_Lancar_Jaya_UI_Tetap.md versi 0.1. Catatan fondasi di bawah merekam tahap pertama saat pengguna memilih **Kerjakan fondasi saja dulu**. Setelah instruksi **Lanjutkan apa yang belum di kerjakan**, alur lanjutan ditambahkan sebagaimana dirinci pada bagian terakhir. Gaya, animasi, JOC, dan fitur lama dipertahankan; catatan penundaan tahap pertama bukan status terbaru.

| ID | Implementasi saat audit | Perubahan fondasi | Dampak visual / keputusan |
|---|---|---|---|
| F01 | Service katalog memfilter active; detail langsung belum memfilter | Tolak detail produk nonaktif dan permintaan baru berbasis ID produk nonaktif | Data tidak tersedia tampil melalui penanganan error yang ada |
| F02 | Detail katalog dengan data contoh dan harga simulasi | Snapshot atribut produk pada pengajuan yang merujuk ID produk | Tidak mengubah tampilan; data asli tetap menunggu pemilik |
| F03 | CustomRequest dengan dimensi wajib, identitas sesi privat | Kunci retry, snapshot model berdasarkan ID, waktu pengajuan server | Tanpa visual baru; ukuran opsional ditunda sesuai pilihan pengguna |
| F04 | AttachmentPicker/List, validasi isi dan akses pemilik | Verifikasi regresi akses dan tipe berkas | Tetap |
| F05 | CostEditor untuk pemeriksaan/penawaran JOC | Pertahankan pemeriksaan role dan versi | Kontrol klarifikasi/tolak ditunda |
| F06 | Penawaran tersimpan per revisi | Tambahkan ID, mata uang, versi, snapshot spesifikasi, pembuat; pertahankan penawaran lama | Tetap; isian cakupan/waktu dan penawaran manual belum disetujui |
| F07 | Approval versi record aktif; stale ditolak | Retry aman dengan kunci yang sama, pemeriksaan payload | Tetap |
| F08 | Revisi sebelum persetujuan; sesudahnya dikunci | Retry aman dan riwayat aksi | Revisi pascapersetujuan ditunda; tidak membuka penguncian sepihak |
| F09 | Fulfillment terpisah dengan prasyarat DP/pelunasan | Tidak mengubah kebijakan produksi atau pembayaran | Tetap; perlu keputusan usaha sebelum perubahan alur |
| F10 | Riwayat revisi dan pemeriksaan | Log aksi bertimestamp, proyeksi pelanggan tanpa biaya internal | Tidak menambahkan komponen riwayat baru |
| F11 | Akses server berdasarkan pemilik/role | Cache retry dibatasi pemilik, role, endpoint, serta akses saat replay | Tetap |
| F12 | HTTP mutasi dibungkus transaksi; update memakai versi; pengajuan belum idempoten | Idempotensi custom-order plus fingerprint payload; kunci stabil saat retry dari formulir | Tetap |

Baseline yang berhasil sebelum perubahan: hash CSS dan komponen animasi di tmp/prd-baseline/styles.json. Perekaman video awal tidak tersedia karena binary ffmpeg Playwright belum terpasang; percobaan screenshot awal terhenti menunggu networkidle. Karena itu tidak mengklaim perbandingan pixel sebelum/sesudah atau verifikasi seluruh animasi. Tidak memperbarui dependency untuk mengatasinya. Screenshot formulir setelah perubahan tersedia pada verified-form-1440.png dan verified-form-390.png di direktori yang sama.

Belum termasuk tahap ini: klarifikasi, penolakan, ukuran belum diketahui, penawaran dengan waktu/cakupan terstruktur, perubahan kesepakatan setelah disetujui, CBF, aturan kustom otomatis, migrasi admin terpisah, pembayaran otomatis. Batas dimensi lama adalah batas prototipe, bukan aturan usaha terverifikasi. Tidak mengklaim seluruh F01–F12 PRD selesai.

## Hasil implementasi fondasi

- HTTP mutasi custom order yang membawa Idempotency-Key menyimpan respons dalam transaksi yang sama dengan perubahan data. Pemilik, role dan endpoint menjadi bagian cakupan cache. Payload berbeda pada kunci sama ditolak; akses pemilik diperiksa lagi ketika replay. Klien formulir sekarang mempertahankan kunci per operasi/payload selama komponen aktif. Klien lama tanpa kunci masih didukung; retry setelah halaman ditutup/dimuat ulang belum dijamin memakai kunci yang sama.
- Tautan konfigurator membawa productId. Server memeriksa produk aktif dan menyimpan snapshot nama, atribut, dimensi dengan satuan mm, foto asli bila tersedia dan harga referensi terverifikasi bila tersedia (selain itu null). Formulir bebas tanpa referensi ID tetap didukung. Penonaktifan tidak menghapus record pesanan lama.
- Penawaran baru mempunyai ID, nomor revisi, mata uang IDR, snapshot spesifikasi dan pembuat internal. Identitas pembuat internal tidak dikirim ke pelanggan. Waktu pengajuan/pembaruan dan log aksi ditambahkan untuk record baru/perubahan berikutnya; tidak merekayasa riwayat lama.
- Penambahan metadata bersifat aditif pada JSON record. Tidak ada migrasi destruktif atau penulisan ulang seluruh database; record lama tanpa metadata tetap terbaca. Persetujuan lama dan biaya JOC tidak dihapus.

## Verifikasi 23 Oktober 2026

- `node --import tsx --test tests/prd-foundation.test.ts tests/job-order.test.ts tests/attachments.test.ts tests/commerce.test.ts`: 9 tes lulus. Termasuk retry bersamaan, konflik payload, dua revisi bersamaan, tab versi lama, snapshot katalog, produk nonaktif, akses lampiran, biaya internal, DP dan transisi produksi.
- TypeScript dan ESLint pada file perubahan inti lulus.
- Browser dengan API tiruan: respons gagal lalu retry menggunakan kunci sama, konfirmasi berhasil; tidak membuat pesanan nyata untuk pemeriksaan ini.
- Formulir 1440 dan 390 px tidak overflow horizontal; screenshot mobile diperiksa. Hash seluruh file CSS serta komponen Hero/DesignStories yang dicatat tetap sama. JSX visual tidak diubah; perubahan frontend hanya handler, kunci retry dan parameter URL.
- Server web/API dimuat ulang dan berhasil menyala dengan database yang sama. Pengujian otomatis domain/API menggunakan database terisolasi.

## Tahap berikut yang memerlukan persetujuan

Usulan penempatan: gunakan kartu pesanan pengelola yang ada untuk klarifikasi/tolak dan field cakupan/waktu; kartu pelanggan untuk menjawab/menolak; formulir revisi yang ada untuk perubahan pascapersetujuan; input ukuran boleh kosong. Pengguna memilih fondasi saja pada tahap ini, sehingga usulan tidak diimplementasikan. Prasyarat produksi, pembayaran, pembatalan dan penyerahan tetap menunggu keputusan usaha; tidak diisi dengan kebijakan rekaan.

## Kelanjutan implementasi — 23 Oktober 2026

Instruksi lanjutan pengguna diterapkan pada formulir dan kartu pesanan yang sudah ada. Tidak ada perubahan file CSS atau desain navigasi. Kontrol tambahan memakai kelas tombol, panel, field dan ringkasan yang sudah tersedia.

| Area | Status terbaru |
|---|---|
| F03 | Ukuran boleh kosong, disimpan sebagai null dan ditampilkan sebagai “Belum diketahui”; nol/negatif tetap ditolak. Label model menjadi “Model furnitur”. |
| F05 | Pengelola memulai pemeriksaan, meminta klarifikasi atau menolak dengan alasan. Pelanggan menjawab klarifikasi. Role, kepemilikan, status dan versi diperiksa server. |
| F06 | Penawaran manual tersedia selain JOC. Penawaran baru wajib memuat cakupan termasuk/tidak termasuk, perkiraan waktu dan dasar perhitungan waktu. Penawaran yang sudah terbit tidak ditimpa. |
| F07 | Pelanggan dapat menyetujui atau menolak penawaran dengan alasan; keputusan hanya berlaku untuk revisi penawaran tersebut. |
| F08 | Revisi dapat diajukan sesudah persetujuan. Kesepakatan lama tetap terlihat dan berlaku sampai revisi baru disepakati. Penolakan revisi tidak membatalkan kesepakatan sebelumnya. |
| F09 | Kelayakan pemenuhan dan dasar tagihan mengacu pada revisi terakhir yang disetujui, bukan usulan revisi yang belum disetujui. Tahap produksi yang sudah berjalan tetap tersimpan. |
| F10 | Kartu menampilkan waktu pembaruan, riwayat klarifikasi, alasan penolakan, penawaran, keputusan dan aksi. Identitas pembuat internal serta biaya internal tidak diproyeksikan ke pelanggan. |

### Batasan yang sengaja dipertahankan

- Jika tagihan sudah terbit, persetujuan revisi dengan harga berbeda ditolak dengan penjelasan bahwa penyesuaian pembayaran harus disepakati dahulu. Tidak mengubah tagihan, menghapus pembayaran, atau membuat pengembalian dana otomatis. Persetujuan revisi dengan harga sama tetap didukung.
- Pembatalan kesepakatan, kompensasi, perubahan DP, pengembalian dana, jadwal produksi dan kebijakan pengiriman belum direkayasa. Memerlukan keputusan pemilik usaha.
- Data contoh, batas dimensi prototipe dan simulasi JOC bukan validasi biaya produksi nyata. CBF, aturan kustom otomatis, migrasi admin dan pembayaran otomatis tetap di luar implementasi ini.
- Record lama tanpa metadata/cakupan baru tetap terbaca. Retry setelah reload halaman masih memiliki keterbatasan kunci yang dijelaskan pada tahap fondasi.

### Verifikasi kelanjutan

- Seluruh 18 tes domain/API lulus, termasuk klarifikasi, akses, ukuran kosong, penawaran immutable, penolakan, revisi setelah persetujuan, perlindungan tagihan dan kesinambungan produksi.
- Empat tes browser lulus: alur klarifikasi–penawaran manual–persetujuan–revisi; konfigurator ke formulir; alur JOC; serta pemeriksaan responsif dan aksesibilitas pada halaman yang diuji.
- TypeScript dan lint file inti yang berubah lulus. Pengujian browser menggunakan pesanan sintetis lokal, tanpa mengirim WhatsApp atau pembayaran nyata. Tes domain/API memakai database terisolasi.
- Formulir revisi mobile 390 px tidak overflow horizontal; bukti gambar tersedia di `docs/evidence/prd-amendment-mobile.png`. Tidak mengklaim seluruh halaman atau animasi telah diuji secara visual maupun UAT oleh pemilik.
