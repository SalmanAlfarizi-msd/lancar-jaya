# Operasional, adapter, dan batas produksi

## Arsitektur

Next 16 App Router menyajikan shell/katalog dan data produk/konten awal melalui SSR. React menangani konfigurator, pencarian, dialog, akun dan admin. `/v1/*` diteruskan ke Nest 12 pada port 4000. Semua otoritas bisnis berada pada `Service`; route Next tidak menghitung transaksi.

PGlite adalah adapter PostgreSQL lokal single-process. Nest menserialkan permintaan dan membungkus mutasi ke transaksi PostgreSQL. Quote menggunakan hash SHA-256, versi aturan/price book, expiry; pembelian menyimpan snapshot. Ledger, coupon redemption, order, cart clearing, webhook event dan idempotency berada dalam transaksi yang sama. Semua akses privat memakai owner sesi; admin diperiksa terpisah. Tidak ada mode pembayaran live.

## Endpoint

| Operasi | Endpoint |
|---|---|
| Katalog/filter/sort/pagination | GET `/v1/catalog?category=&color=&material=&sort=price-up&cursor=0&limit=8` |
| Pencarian | GET `/v1/search?q=` |
| Produk/konten | GET `/v1/products/:id`, `/v1/pages/:id` |
| Sesi/profil demo/logout | GET `/v1/session`; POST `/v1/auth/sandbox`, `/v1/auth/logout` |
| Staff session | POST `/v1/auth/admin` (ADMIN_KEY) |
| Validasi/quote | POST `/v1/configurations/validate`, `/v1/quotes` |
| Desain/versi | GET/POST `/v1/designs`; GET/PATCH `/v1/designs/:id` |
| Share publik tanpa PII | POST `/v1/shares` (designId); GET `/v1/shares/:id` |
| Wishlist | GET/POST `/v1/wishlist`; DELETE `/v1/wishlist/:id` |
| Cart | GET `/v1/cart`; POST `/v1/cart/items`; PATCH/DELETE `/v1/cart/items/:id` |
| Final pricing | POST `/v1/checkout/preview` |
| Checkout | POST `/v1/checkout`, wajib Idempotency-Key |
| Pesanan | GET `/v1/orders`, `/v1/orders/:id` |
| Simulator payment | POST `/v1/sandbox/payment` (order owner only) |
| Webhook sandbox | POST `/v1/webhooks/payment`, HMAC SHA-256 raw request body pada X-Signature |
| Saldo hadiah milik sesi | GET `/v1/giftcards` (tanpa code hash) |
| Akun | GET `/v1/account` |
| Bantuan/consent/B2B | POST `/v1/tickets`, `/v1/newsletter`, `/v1/newsletter/unsubscribe`, `/v1/b2b` |
| Admin | GET `/v1/admin`; PATCH `/v1/admin/products/:id`, `/v1/admin/pages/:id`, `/v1/admin/tickets/:id`; POST `/v1/admin/production` |

Response error: code, message, fieldErrors, requestId, retryable. REST saat ini belum menyediakan OpenAPI schema generated/SDK. Batasi body API pada deployment proxy. Limit saat ini 300 request/menit/IP, bukan limiter terdistribusi atau rate limit per biaya endpoint.

## Adapter yang belum tersedia

| Komponen | Sandbox sekarang | Data/kredensial yang dibutuhkan |
|---|---|---|
| Auth | Guest session dan profil lokal | Provider maintained, client ID/secret, callback domain, verifikasi email, penghapusan akun |
| Payment | State machine simulator + signed webhook | Provider bisnis, server secret, signature specification, hosted checkout, rekonsiliasi/refund |
| Shipping | Tarif contoh Rp150.000 | Wilayah, layanan, ongkir, SLA, tracking API, kapasitas perakitan |
| Produksi | Quote dan job specs demo | Material/supplier, toleransi, joint/hardware, safety tests, kapasitas, kalender, BOM cut list |
| Email/newsletter | Consent/tiket di database | Email provider, domain terverifikasi, consent/policy final, worker/outbox delivery |
| Aset/CDN | PNG/WebP lokal, 3D prosedural | Foto asli dan lisensi, model GLB, texture, bucket/CDN, signed upload |
| Database produksi | PGlite filesystem | PostgreSQL server, typed ORM/migrations normalisasi, pooling, secrets, backups |
| Hosting | Loopback lokal | Tujuan deployment, domain/TLS, CI/CD, observability, secret manager |

## Rilis dan rollback

1. Selesaikan matriks pending/blocked yang masuk cakupan rilis, terutama data usaha dan layanan eksternal.
2. Jalankan install frozen lockfile → typecheck → lint → unit/integration → production build → E2E/a11y.
3. Ambil backup, uji restore ke target baru, catat versi aplikasi dan migrasi.
4. Deploy staging dengan data sintetis dan sandbox provider. Jangan hanya mengubah label sandbox menjadi live.
5. Uji signature webhook, idempotency, total, data ownership, invoice dan refund sesuai provider yang dipilih.
6. Produksi memerlukan database eksternal dan skema normal, CSRF/nonce CSP hardened, limiter persisten, queue/outbox/dead-letter, monitoring dan alert.
7. Rollback aplikasi ke artefak sebelumnya; jangan menurunkan skema database secara destruktif. Restore snapshot hanya setelah review kehilangan data dan pada target baru.

## Keamanan yang ada dan batasnya

Cookie HttpOnly/SameSite; Secure opsional untuk HTTPS. Session token hash; data privat no-store. Origin validation pada mutasi browser, JSON bodies tanpa CORS, owner checks, admin gate, prepared SQL, optimistic versioning, raw-body HMAC untuk webhook. Header nosniff, frame deny, referrer policy, permissions policy dan CSP tersedia. CSP masih menggunakan unsafe-inline untuk bootstrap Next dan style; perlu nonce-based CSP sebelum produksi sensitif. Domain rules divalidasi server; renderer tidak menentukan harga.

Tidak ada upload, data kartu, analytics, SMTP atau panggilan payment live. Jangan masukkan PII pelanggan asli. Aplikasi belum menjalani penetration test, audit dependency lengkap, load test, atau observasi Core Web Vitals lapangan. Notifikasi payment expired belum otomatis: simulator/manual state digunakan. Expired quote/order ditolak saat aksi relevan; scheduled worker/outbox masih pending.
