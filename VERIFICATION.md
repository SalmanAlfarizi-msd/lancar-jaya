# Hasil verifikasi — 18 Oktober 2026

**Hasil:** build sandbox lokal dapat digunakan dari konfigurasi produk hingga pesanan/pembayaran demo. Ini bukan penerimaan penuh seluruh blueprint atau persetujuan rilis produksi. Rincian implemented/partial/pending/blocked terdapat di `IMPLEMENTATION_MATRIX.md`; 280 butir sumber tetap diinventarisasi dalam `REQUIREMENT_REGISTER.md`.

## Pemeriksaan yang benar-benar dijalankan

| Pemeriksaan | Hasil akhir | Bukti/reproduksi |
|---|---|---|
| Instalasi dependency | Lulus, exact versions + lockfile | pnpm install, package.json, pnpm-lock.yaml |
| Typecheck strict | Lulus, 0 error | `node node_modules/typescript/bin/tsc --noEmit` |
| ESLint | Lulus, 0 error | `node node_modules/eslint/bin/eslint.js apps packages tests` |
| Unit/integration/database | **7 tes lulus** | tests/domain.test.ts, api.test.ts, ledger.test.ts, backup.test.ts |
| Production build | Lulus | `node node_modules/next/dist/bin/next build apps/web --webpack` |
| Browser Edge / Playwright | **10 tes lulus**, 19,0 detik | tests/browser/store.spec.ts; playwright-report/index.html |
| Aksesibilitas otomatis | 0 pelanggaran axe pada halaman/state yang diuji | Home, katalog, konfigurator, dialog pencarian; WCAG 2 A/AA dan 2.1 AA tags |
| Responsive overflow | Lulus pada 360, 390, 768, 1024, 1440 px | Home, katalog, storage PDP, checkout kosong; 20 screenshot |
| Runtime JS | Tidak ada pageerror selama skenario browser | beforeEach/afterEach collector pada browser tests |
| Backup–restore | Schema dan ID record cocok setelah restore snapshot | tests/backup.test.ts; database baru dalam memori |

Alur E2E: buka Senada → ubah lebar 200 cm → simpan desain → tambahkan keranjang → pastikan label 200 × 160 × 32 cm → checkout dengan data sintetis → pesanan pending → uji paid → heading pembayaran demo diterima.

Tes backend memeriksa bounds dan step dimensi, span kolom, kedalaman laci, kompatibilitas material, graph sofa overlap/disconnected, integer pricing, kepemilikan quote/design/order, optimistic conflict, idempotency cart/checkout, expiry quote, jumlah pembayaran, duplicate event, terminal transition, order snapshot tidak berubah setelah update katalog, admin gate/audit, consent wajib dan unsubscribe.

Tes ledger memeriksa kode hadiah tidak tersimpan plaintext, saldo issue/reserve/release, penolakan saldo habis, replay payment tidak menggandakan pengembalian saldo, kupon satu kali, total yang berubah ditolak, dan rollback transaksi. Semua ini menggunakan sandbox lokal; tidak ada transaksi uang atau komunikasi kepada pihak lain.

Tes 3D memeriksa canvas Three tampil, perpindahan ke diagram 2D, dan simulasi kegagalan WebGL melalui penggantian getContext pada browser pengujian. Fallback diagram tetap terlihat dan tombol add-to-cart tetap dapat digunakan.

## Temuan yang diperbaiki

- Label dimensi keranjang semula bergantung urutan key JSONB; kini eksplisit width → height → depth.
- Kontras teks subheading/cerita warna/breadcrumb/catatan preview ditingkatkan setelah temuan axe, lalu suite lengkap dijalankan ulang hingga lulus.
- Permintaan awal sesi disinkronkan agar request cart/wishlist tidak membuat owner berbeda.
- Mutasi checkout/ledger/payment dibungkus transaksi PostgreSQL; webhook memakai raw body untuk HMAC.
- Instalasi pnpm awal membutuhkan persetujuan esbuild dan metadata jaringan; instalasi akhir lulus.
- Isolasi localhost serta worker build Windows menghalangi percobaan awal; preview/tes/build dijalankan dengan izin yang sesuai. Review persetujuan sempat kehabisan kuota pada 17 Oktober; pada 18 Oktober retry diizinkan dan pemeriksaan selesai.

## Inspeksi visual

Screenshot dihasilkan pada `test-results/visual-<width>-<route>.png`. Inspeksi visual model dilakukan pada home desktop/mobile, katalog desktop, konfigurator mobile, dan preview 3D desktop. Crop hero, grid kartu, wrap heading, panel konfigurator, posisi kontrol, dan footer diperiksa. Screenshot checkout responsive pada suite merupakan state kosong, **bukan** verifikasi semua field checkout pada mobile. Checkout berisi data diuji dalam E2E desktop.

Salinan representatif yang dipertahankan: `docs/evidence/home-desktop.png`, `home-mobile.png`, `catalog-desktop.png`, `configurator-mobile.png`, `configurator-3d.png`.

## Belum diverifikasi / belum selesai

- Seluruh kombinasi konfigurasi; keselamatan manufaktur; detail BOM/joint/hardware; harga/kapasitas/lead time nyata.
- Live auth/payment/shipping/email; real webhook provider; refund/reconciliation; account lintas perangkat; invoice legal.
- Screen reader nyata, zoom browser 200%, portrait/landscape semua state, mobile keyboard overlays, Safari/Firefox/iOS/Android, perangkat GPU rendah sungguhan.
- Full penetration/load/security audit, distributed concurrency, Core Web Vitals p75 lapangan, backup produksi terenkripsi/terjadwal, observability/alerts.
- Semua fitur partial/pending pada matriks (antara lain review/creator, seluruh home CMS, B2B approval, sample inventory, admin lengkap, normalized production schema dan worker/outbox).

Lulus axe otomatis tidak sama dengan sertifikasi aksesibilitas. Lulus tes representatif tidak berarti seluruh spesifikasi sudah diterapkan.

## Meninjau hasil

Jalankan `pnpm dev`, lalu buka **http://localhost:3000**. Untuk versi yang diuji dengan build produksi, jalankan `pnpm build` lalu `pnpm start`. API berada di http://127.0.0.1:4000/v1/health. Tidak ada deployment publik/staging. Preview proses milik sesi dihentikan setelah verifikasi; kode, database sandbox dan bukti tetap tersedia.

Panduan env, seed, migrasi, backup, restore, akses admin dan batas produksi: README.md serta docs/RUNBOOK.md. Semua aset ilustrasi dan font telah disimpan di workspace; provenance ada di docs/ASSETS.md.
