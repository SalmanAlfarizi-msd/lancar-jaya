# Lancar Jaya — studio furniture custom

> **Catatan versi publik:** nomor WhatsApp, alamat detail usaha, titik peta, dan beberapa screenshot yang menampilkan data tersebut disamarkan atau tidak disertakan di repository ini. Nilai asli hanya ada di salinan lokal pemilik.

Versi utama sejak 19 Oktober 2026 mengikuti **Draf Pengajuan Judul Skripsi Salman Alfarizi, revisi 15 Oktober 2026**: pemesanan lemari kustom, pemeriksaan pengelola, estimasi Job Order Costing, penawaran, revisi, dan persetujuan. Identitas visual dikembangkan dari proyek sebelumnya yang terinspirasi Tylko; tidak ada afiliasi dengan Tylko.

## UI dan fitur yang dipertahankan

Atas koreksi pengguna, UI studio sebelum perombakan kembali menjadi tampilan utama: hero, navigasi Koleksi/Inspirasi/Showroom/Profesional, seluruh kategori, rail produk otomatis, konfigurator 3D, favorit, keranjang, checkout demo, dan admin lama tetap tersedia. Alur skripsi ditambahkan, bukan menggantikan fitur tersebut. Fokus lemari adalah fokus penelitian, bukan pembatasan katalog usaha.

## Tambahan alur skripsi

Menu **Pesan Kustom** menggantikan menu Kerja Sama; URL lama `/pro` juga membuka formulir kustom. Checkout menyediakan **Buat pesanan & buka WhatsApp**: simpan pesanan melalui API, lalu siapkan pesan ke nomor pengelola yang dikonfirmasi pengguna. Nomor dan pembuat pesan berada di `packages/domain/whatsapp.ts`. Pengunjung tetap harus menekan Kirim di WhatsApp; website tidak mengklaim pesan terkirim atau pesanan sudah dibayar. Jika popup diblokir, tautan **Lanjutkan ke WhatsApp** tetap tersedia pada halaman pesanan. Pesan memuat barang, konfigurasi, jumlah, estimasi harga, nama, serta alamat penerima; biaya tetap diberi label simulasi. Uji `tests/browser/whatsapp.spec.ts` mencegat permintaan WhatsApp dan tidak menghubungi penerima.

- `/katalog`: seluruh koleksi tetap tersedia; konfigurator lemari memiliki tautan pengajuan yang membawa ukuran, warna, dan bahan terpilih.
- `/custom-order`: formulir spesifikasi pelanggan.
- `/pesanan-custom`: status, riwayat versi, revisi, dan persetujuan penawaran.
- `/admin/custom-orders`: pemeriksaan spesifikasi dan lembar biaya internal. Kunci staf tersedia pada `ADMIN_KEY` di `.env` lokal; jangan membagikan atau menyertakannya dalam laporan.
- `/cara-pesan`: penjelasan alur kustom. `/admin` tetap menampilkan fitur pengelolaan lama dan tautan ke lembar biaya.

Contoh perhitungan draf menghasilkan bahan Rp2.700.000 + tenaga kerja Rp640.000 + overhead Rp160.000 = biaya produksi Rp3.500.000; markup 25% menghasilkan penawaran Rp4.375.000. Semua merupakan simulasi, bukan biaya nyata usaha. Detail biaya tidak dikirim pada respons pelanggan. Pengguna masih berbasis sesi browser, belum autentikasi produksi.

Database versi ini: `.data/lancar-jaya-thesis`. Database demo lama `.data/lancar-jaya` dipertahankan tetapi gagal dibuka karena checkpoint tidak valid saat restart; datanya belum dipulihkan dan tidak dimigrasikan. Jangan membuka direktori PGlite dari dua proses sekaligus. Launcher kini memeriksa port sebelum menjalankan API dan memisahkan port web 3000 dari API 4000.

Rincian perubahan dan hasil pengujian: [penyesuaian draf skripsi](docs/THESIS_ALIGNMENT.md). Uji browser aktif: `node node_modules/@playwright/test/cli.js test tests/browser/thesis.spec.ts`. Suite `store.spec.ts` dan `thesis.spec.ts` sama-sama aktif untuk memeriksa fitur lama dan tambahan skripsi.

## Acuan skripsi

Dokumen [acuan awal](docs/ACUAN_SKRIPSI.md) dibuat sebelum draf pengguna tersedia dan bersifat historis. Draf pengguna menjadi dasar penyesuaian terbaru; judul yang diajukan belum dinyatakan disetujui pembimbing.

## Menjalankan

**Cara cepat Windows:** klik dua kali `MULAI-LANCAR-JAYA.cmd`, tunggu pesan `Ready`, lalu buka http://localhost:3000. Biarkan jendela peluncur tetap terbuka. Peluncur memakai Node bundled Codex jika tersedia, sehingga tidak bergantung pada pnpm di PATH terminal Anda.

Prasyarat: Node **24.19.0**, pnpm **11.25.0**. PowerShell dari folder proyek:

```powershell
pnpm install --frozen-lockfile
Copy-Item .env.example .env
pnpm dev
```

- Website: http://localhost:3000
- API kesehatan: http://127.0.0.1:4000/v1/health
- Katalog lemari: `/katalog`; pengajuan spesifikasi: `/custom-order`; pemantauan: `/pesanan-custom`
- Keranjang `/keranjang`, akun `/akun`, admin `/admin`
- Untuk build produksi lokal: `pnpm build`, lalu `pnpm start`.
- Server mendengarkan loopback. `localhost:3000` merupakan origin UI yang diizinkan untuk mutasi. Jika menggunakan origin lain, ubah `WEB_ORIGIN` juga.

Jika pnpm pada sandbox Windows tidak dapat mengakses store global, jalankan terminal Windows biasa dari folder proyek. Alternatif pemeriksaan tanpa wrapper pnpm:

```powershell
node node_modules/typescript/bin/tsc --noEmit
node node_modules/eslint/bin/eslint.js apps packages tests
node --import tsx --test tests/domain.test.ts tests/api.test.ts tests/ledger.test.ts tests/backup.test.ts
node node_modules/next/dist/bin/next build apps/web --webpack
node scripts/dev.mjs --production
node node_modules/@playwright/test/cli.js test
```

Tes browser menggunakan **Microsoft Edge** lokal (`channel: msedge`). Jalankan server terlebih dahulu. Pada OS lain, ganti channel di `playwright.config.ts` dan instal browser Playwright yang sesuai. Port 3000/4000 harus bebas. Jangan menjalankan dua API pada direktori PGlite yang sama.

## Fitur studio yang tetap tersedia

Fitur studio berikut tetap dapat digunakan bersama tambahan pesanan kustom di atas.

1. Buka rak, ubah ukuran/kolom/material/warna/isi kompartemen. Konfigurasi invalid tidak mendapat quote.
2. Pilih **Lihat 3D**, putar/zoom dengan pointer; **Diagram 2D** tetap dapat dipakai tanpa WebGL. Render geometri prosedural, bukan model hasil produksi.
3. Simpan rancangan; buka `/akun` untuk memulihkannya atau membuat tautan publik yang hanya berisi konfigurasi.
4. Tambahkan ke keranjang. Quote berlaku 15 menit. Isi checkout dengan **data sintetis** dan tinjau total server.
5. Pesanan awal berstatus pending. Gunakan tombol **Uji paid/failed/expired/cancelled/pending**. Mengubah query URL tidak mengubah status pembayaran.
6. Kupon **DEMO10**: minimum Rp500.000, diskon 10% maksimal Rp300.000, satu kali per sesi, tidak berlaku untuk kartu hadiah. Pemakaian tetap tercatat meskipun pembayaran gagal; ini aturan sandbox, bukan kebijakan usaha.
7. Pembelian kartu hadiah sandbox: setelah paid, salin kode sekali tampil. Backend menyimpan hash saja. Kode dapat digunakan pada checkout berikutnya; saldo dicadangkan atomik dan dikembalikan pada failed/expired/cancelled. Tidak ada uang nyata atau email hadiah.
8. Tiket bantuan, aplikasi B2B dan persetujuan newsletter masuk database lokal. Newsletter tidak mengirim email; tersedia pembatalan consent.

## Akses staf

Isi `ADMIN_KEY` pada `.env` dengan string acak minimal 32 karakter, restart API, lalu masukkan di `/admin`. Jangan memasukkan rahasia ke Git atau chat. Tidak ada kunci admin bawaan. Admin dapat mengedit nama/deskripsi/status produk, halaman CMS, status tiket, melihat aplikasi dan audit, serta membuat spesifikasi job produksi untuk pesanan paid. Harga/rules demo berada di domain versioned, bukan editor produksi siap pakai.

Identitas pengunjung menggunakan cookie HttpOnly/SameSite, token acak yang disimpan sebagai hash, masa berlaku 7 hari. Profil sandbox hanya mempromosikan sesi pengunjung saat ini; **bukan autentikasi email nyata, tidak dapat digunakan sebagai identitas lintas perangkat**. Provider auth produksi belum dikonfigurasi. Logout menghapus sesi; buat tautan berbagi/simpan informasi yang diperlukan sebelum logout. Set `COOKIE_SECURE=true` hanya ketika menjalankan HTTPS.

## Database, seed, migrasi

`apps/api/db.ts` membuat skema versi 1 dan seed idempotent secara otomatis. Penyimpanan `.data/lancar-jaya` menggunakan **PGlite 0.5.10 (PostgreSQL WASM)** pada disk. Ini bukan JSON/localStorage sebagai database transaksi. LocalStorage hanya menyimpan draft dan riwayat tampilan.

Skema sandbox memakai `records(kind,id,owner,version,data JSONB,created_at)`, `sessions`, `events`, `idempotency`, `migrations`. Jenis record meliputi product, page, quote, design, share, cartItem, order, giftcard, giftLedger, redemption, profile, ticket, b2b, consent, production, audit. Constraint PK, indeks owner, prepared statements, version checks, transaksi database, dan antrian operasi lokal digunakan. **Skema ini belum menormalisasi seluruh entitas/FK pada §17**; lihat backlog sebelum migrasi ke PostgreSQL eksternal multi-instance.

Harga berupa integer rupiah (IDR pada precision tampilan 0). Konfigurasi storage menggunakan integer mm. Quote dan order memuat snapshot konfigurasi/harga immutable. Margin pada rumus demo adalah **markup biaya 30%**, bukan margin laba 30%. Material demo memiliki waste allowance 12%; tarif bukan tarif bisnis yang sudah disetujui.

## Backup dan restore

Hentikan server terlebih dahulu. Jangan membuka direktori PGlite yang sedang dipakai API melalui proses lain.

```powershell
pnpm db:backup
# Output: backups/lancar-jaya-<timestamp>.tar.gz
node --import tsx scripts/backup.ts restore backups/<nama-file>.tar.gz .data/restore-review
```

Restore hanya menerima direktori baru dan tidak menimpa database lama. Periksa hasil pada salinan dengan `DATABASE_PATH=.data/restore-review`, lalu jalankan smoke test. Backup–restore snapshot diuji dalam `tests/backup.test.ts`. Jadwal backup, retensi, enkripsi backup, dan restore produksi belum dioperasionalkan.

## Batas rilis

Lihat **IMPLEMENTATION_MATRIX.md**, **REQUIREMENT_REGISTER.md**, **VERIFICATION.md**, **TECH_VERSIONS.md**, dan **docs/RUNBOOK.md**. Jangan mengaktifkan penjualan nyata sebelum aturan manufaktur, aset/foto produk, price book, pajak, pengiriman, garansi, legal, auth, payment, database produksi, dan keamanan deployment disetujui. Nomor transaksi, data katalog, harga, dan ilustrasi seluruhnya demo.

Tidak ada repository Git pada kondisi awal. Lockfile telah dibuat dan disertakan, tetapi belum ada commit/push Git atau deployment publik.

## Aset

- `apps/web/public/interior-concept.png` dan `.webp`: dibuat menggunakan tool imagegen bawaan, digunakan sebagai ilustrasi konsep AI. Prompt dan provenance: `docs/ASSETS.md`.
- Font DM Sans tersimpan lokal di `apps/web/public/fonts/`, lisensi SIL Open Font License pada `OFL.txt`; fallback Arial/sans-serif sistem. Tidak memakai Messina.
- Diagram produk dan geometri 3D merupakan kode asli yang mengikuti konfigurasi demo.
