# Audit kesesuaian website Lancar Jaya dengan pedoman skripsi

Tanggal pemeriksaan: 21 Oktober 2026. Audit dokumen dan kode; tidak mengubah website. Nomor halaman berikut adalah nomor halaman PDF, termasuk sampul, bukan nomor tercetak.

## Kesimpulan

Website sudah mendukung arah penelitian pengembangan e-commerce custom order dengan estimasi Job Order Costing (JOC). Namun, belum dapat dinyatakan memenuhi seluruh ketentuan skripsi atau siap ujian: bukti penelitian lapangan, validasi biaya, naskah, referensi utama, dan administrasi belum tersedia untuk diperiksa. Tidak ditemukan ketentuan yang mewajibkan perubahan desain UI, font website, dark mode, payment gateway, atau aplikasi admin terpisah. Ketentuan tipografi pedoman berlaku untuk laporan.

## Sumber dan cakupan

1. Panduan Skripsi-2026.pptx.pdf, 22 halaman, TA 2026/2027.
2. Pedoman Skripsi IF.pdf, 46 halaman, memuat SK Dekan 14 Januari 2025, format dan contoh penulisan.
3. Syarat administrasi Ujian Pra-Skripsi dan Ujian Skripsi 2026.pdf, 3 halaman.

Seluruh teks halaman dibaca. Halaman bergambar tentang pendaftaran dan sertifikat bahasa serta ketentuan penyelesaian diperiksa melalui render. Pedoman berisi contoh judul NLP, abstrak Bitcoin, dan penelitian plat nomor: itu contoh penulisan, bukan kewajiban menambahkan AI/NLP pada website. Audit implementasi berfokus pada inti custom order/JOC, dokumentasi fitur, dan tes terkait; bukan audit keamanan menyeluruh atau pengujian semua halaman.

## Matriks kesesuaian

| Aspek | Dasar | Kondisi dan keputusan |
|---|---|---|
| Masalah, tujuan, manfaat yang saling terhubung | Pedoman hlm. 31–33 | Sistem mendukung objek penelitian pengembangan. Bukti masalah usaha, rumusan masalah final, dan tujuan terukur perlu disahkan melalui penelitian; website tidak membuktikan adanya masalah atau manfaat aktual. |
| Landasan ilmiah dan perbandingan penelitian terdahulu | Pedoman hlm. 34; Panduan hlm. 5–6 | Belum dapat memverifikasi jurnal acuan utama yang memenuhi indeks dan relevan dengan metode/bidang kajian. Referensi desain Tylko bukan pengganti jurnal. |
| Metodologi yang beralasan, subjek, pengumpulan/analisis data dan evaluasi | Pedoman hlm. 38–39 | Dokumen proyek menyebut usulan DSR. Belum ditemukan bukti seluruh tahapan dilaksanakan atau metode disetujui pembimbing. Iterasi UI dan tes otomatis tidak sama dengan penelitian lapangan. |
| Pengajuan kustom dan versi spesifikasi | Kesesuaian terhadap fokus draf, bukan fitur wajib eksplisit dalam PDF | Ada pengajuan, lampiran, review, penawaran, revisi dan persetujuan versi aktif. Implementasi pada apps/api/custom-orders.ts dan apps/web/components/CustomOrders.tsx. |
| Estimasi JOC | Kesesuaian terhadap fokus draf | packages/domain/job-order.ts menghitung bahan, tenaga kerja, overhead dan markup. Sudah ada sumber/tanggal/penanda simulasi. Belum divalidasi terhadap catatan biaya usaha. |
| Hasil pengujian dapat dipertanggungjawabkan | Pedoman hlm. 38–39 | Tiga tes pada tests/job-order.test.ts lulus saat audit. Belum menjadi bukti penerimaan pemilik/pelanggan atau akurasi biaya lapangan. |
| Izin dan dokumentasi pengumpulan data | Panduan hlm. 7, 13–14; Administrasi hlm. 1 | Status surat izin, dokumen kerja sama institusional bila berlaku, log kegiatan dan foto belum diketahui. Usaha keluarga tidak otomatis menghapus ketentuan izin penelitian. |
| Laporan lengkap dan format | Panduan hlm. 14, 21; Pedoman hlm. 8, 23, 44–46 | Naskah Bab I–V belum diserahkan untuk audit. Tidak bisa menyimpulkan jumlah halaman, bahasa, format, sitasi atau similaritas telah sesuai. |
| Luaran publikasi | Panduan hlm. 14–15; Administrasi hlm. 3 | Belum terverifikasi. Website tidak menggantikan laporan dan paper. |
| Administrasi akademik | Panduan hlm. 4, 7, 16–19; Administrasi hlm. 1–3 | Tidak dapat dinilai dari kode atau tampilan website. |

## Temuan teknis yang relevan untuk pembahasan skripsi

- Rumus aktual: bahan = jumlah kuantitas × harga satuan; tenaga kerja = jam-orang × tarif; tarif overhead = anggaran overhead / rencana jam-orang; overhead pesanan = tarif × jam-orang pesanan; produksi = bahan + tenaga kerja + overhead; penawaran = produksi + markup. Satuan, pembagi, sumber, tanggal, nilai negatif dan pembulatan divalidasi.
- Contoh sintetis menghasilkan bahan Rp2.700.000, tenaga kerja Rp640.000, overhead Rp160.000, produksi Rp3.500.000 dan penawaran Rp4.375.000 dengan markup 25%. Ini bukti aritmetika contoh, bukan biaya nyata Lancar Jaya.
- Pengelola memasukkan kebutuhan bahan/jam kerja. Sistem belum otomatis menerjemahkan dimensi furniture menjadi daftar potong/kebutuhan bahan. Jangan menjanjikan kalkulasi manufaktur otomatis dari ukuran dalam naskah.
- actualCost masih null pada alur custom order. Belum ada bukti pembandingan estimasi versus biaya aktual produksi. Jika tujuan penelitian hanya estimasi, validasi manual dengan pemilik bisa dirancang sesuai arahan pembimbing; fitur pencatatan realisasi tidak otomatis wajib dari PDF.
- API memisahkan proyeksi pelanggan dari biaya/catatan internal, memeriksa kepemilikan dan role, mempertahankan snapshot revisi, menolak versi lama, dan mengunci persetujuan. Dashboard pengelola tetap tersedia pada route admin dalam proyek yang sama, meskipun tautannya dihilangkan dari menu publik.
- Ada dua konteks harga: kalkulator/katalog demo dan penawaran kustom JOC. Laporan harus menjelaskan perbedaannya dan tidak menganggap seluruh harga katalog berasal dari JOC.
- Fitur akun, pembayaran manual, progres dan lampiran telah dikembangkan. Sebagian dokumen historis THESIS_ALIGNMENT.md/ACUAN_SKRIPSI.md masih memuat batas lama; jangan menyalinnya sebagai status terbaru tanpa mencocokkan kode.
- Foto konsep AI dan contoh testimoni bukan data hasil produksi atau hasil evaluasi pelanggan. Testimonials.tsx secara eksplisit memberi label contoh ulasan.
- WhatsApp membuka pesan untuk dikirim pelanggan; bukan pengiriman otomatis tanpa konfirmasi. Rekening, kebijakan DP dan data operasional tertentu memang ditunda atas permintaan pengguna. Hal ini perlu disebut sebagai batas prototipe, bukan dilengkapi dengan data rekaan.

## Verifikasi baru dalam audit

Perintah: node --import tsx --test tests/job-order.test.ts

Hasil: 3 lulus, 0 gagal, 0 dilewati. Cakupan: contoh perhitungan dan variasi manual; input tidak sah; alur revisi, kerahasiaan biaya, akses pemilik, persetujuan versi aktif dan penguncian. Tes memakai database pengujian, bukan transaksi pelanggan nyata. Seluruh browser test, build dan suite lain tidak dijalankan ulang pada audit ini; hasil terdahulu tidak disebut sebagai hasil baru.

## Ketentuan akademik yang perlu disiapkan

- Pra-skripsi: Bab I–III, satu jurnal utama yang algoritma/bidang kajiannya dipakai, digabung dengan draf saat pendaftaran BIMA. Panduan hlm. 5 menyebut jurnal internasional Scopus/WoS/Copernicus atau SINTA 1–2; kedua calon pembimbing harus ACC.
- Metodologi: jelaskan tipe dan strategi penelitian, partisipan, lokasi, teknik pengumpulan data, analisis, alat, serta evaluasi dan alasan pemilihannya. PDF tidak mewajibkan metode tertentu seperti DSR, Waterfall, SUS atau black-box untuk semua topik.
- Penyelesaian: Panduan hlm. 14 meminta Bab I–V minimal 60 halaman, plagiasi maksimum 19%, log dan foto bila mengambil data lembaga, luaran minimal SINTA 4, sitasi publikasi kedua pembimbing (utamakan relevansi), pembimbing 1 sebagai corresponding author, serta lampiran MoA/IA dan log sesuai penerapannya.
- Format laporan: contoh sampul menyebut judul maksimal 12–15 kata (hlm. 8); daftar pustaka IEEE (hlm. 23); badan teks Times New Roman 12, judul bab 14, margin kiri 4 cm dan lainnya 3 cm, A4 dan spasi 1,5 (hlm. 44–45). Ini tidak mengatur font maupun warna website.
- Administrasi: KRS skripsi, ACC pembimbing, transkrip, bukti bahasa; untuk ujian akhir ada persetujuan maju, pendaftaran lesan SIAMIK, bimbingan 6x tiap pembimbing, BNSP, KKN, PKL, presenter seminar nasional, draf paper, UKT/bebas UKT dan buku skripsi. Status pribadi mahasiswa belum diperiksa.

## Perbedaan antar dokumen: jangan diputuskan sepihak

| Topik | Perbedaan sumber | Tindak lanjut |
|---|---|---|
| Similaritas | Pedoman hlm. 3: kurang dari 25%; Panduan hlm. 14: maksimum 19% | Targetkan maksimum 19% untuk memenuhi keduanya secara angka; konfirmasi aturan pemeriksaan dan pengecualian Turnitin ke prodi. |
| TOEFL pra-skripsi | Administrasi hlm. 1 memberi opsi minimal pernah ikut EPT UPN 1x meskipun belum lulus; Panduan hlm. 4/7 meminta minimal 450 tanpa toleransi | Jangan menganggap pengecualian masih berlaku. Konfirmasi PIC sebelum mendaftar. |
| Bahasa laporan | Pedoman hlm. 46 menyebut bahasa Indonesia baku; Panduan hlm. 21 mewajibkan buku yang dijilid berbahasa Inggris | Konfirmasi tahap/bahasa naskah dengan pembimbing; tidak perlu menerjemahkan UI pelanggan otomatis. |
| Jalur publikasi | Pedoman hlm. 4 mengatur bukti terbit atau LoA dan beberapa kategori sidang; Panduan hlm. 15 menyebut jalur tanpa ujian SINTA 1–2 harus sudah publish, bukan LoA, dan tetap paparan | Jangan mengklaim LoA saja membebaskan ujian; konfirmasi jalur yang dipakai. |
| Contoh format | Pedoman hlm. 23 meminta IEEE, tetapi hlm. 41–43 memuat contoh daftar pustaka bergaya nama-tahun | Gunakan template resmi terbaru dari PIC (hlm. 24) dan konfirmasi konsistensinya. |

Panduan hlm. 18 berjudul ceklis pra-skripsi, tetapi berada pada bagian pendaftaran ujian akhir dan memuat Bab I–V, BNSP dan paper; perlakukan sebagai ketidakselarasan label, cocokkan dengan checklist administrasi ujian akhir. Slide 5 memuat cuplikan lama minimal satu ACC, namun anotasi utama dan checklist menyebut kedua pembimbing. Jangan memakai cuplikan lama untuk mengurangi persyaratan.

## Prioritas tindak lanjut

1. Tetapkan masalah dan cakupan penelitian serta jurnal utama bersama pembimbing; bedakan metode penelitian, metode pengembangan dan JOC sebagai metode estimasi biaya.
2. Validasi kebutuhan usaha bersama paman: proses pesanan, bahan, satuan, jam kerja, dasar pembebanan overhead dan aturan revisi. Urus izin dan dokumentasikan kegiatan.
3. Susun kasus biaya nyata yang diizinkan pemilik; bandingkan hasil manual dengan sistem, jelaskan selisih/pembulatan dan keputusan pengelola. Jumlah kasus ditentukan rancangan penelitian, tidak dikarang sebagai syarat kampus.
4. Laksanakan pengujian fungsional dan evaluasi pengguna sesuai tujuan. Catat peserta, skenario, tanggal, versi aplikasi, hasil aktual dan bukti; jangan membuat skor sebelum pengujian.
5. Susun Bab I–V dan lampiran sesuai template resmi. Jelaskan hasil dan keterbatasan, bukan hanya screenshot UI.
6. Lengkapi administrasi, luaran dan data operasional yang ditunda pada tahap yang disepakati. Pemisahan aplikasi admin merupakan kebutuhan produk pengguna, bukan syarat eksplisit tiga PDF.

UI yang telah dibangun dapat dipertahankan. Prioritas akademiknya adalah bukti kebutuhan, ketepatan metode dan evaluasi yang dapat diperiksa; bukan menambah animasi atau fitur tanpa hubungan dengan rumusan masalah.
