# Matriks implementasi Lancar Jaya

Tanggal 2026-10-17. Sumber `tylko_instructions.md` dibaca seluruhnya dan tidak diubah. Register 280 butir: `REQUIREMENT_REGISTER.md`. O/T di sumber adalah audit referensi, bukan bukti aplikasi ini.

Kondisi awal: hanya instruksi dan skills, tanpa aplikasi/Git/AGENTS/aset usaha/database/provider. Nama Lancar Jaya dikonfirmasi pengguna. Kemampuan produksi storage/sofa belum dikonfirmasi: semuanya demo. Status partial/pending/blocked tidak berarti selesai. Semua batas audit §22 dipertahankan di `docs/AUDIT_GAPS.md`.

| ID | Requirement | Implemented | Verified | Evidence | Remaining work |
|---|---|---|---|---|---|
| 00 | Inventaris/fase/versi/bukti | implemented | Dokumen dan registry dibaca | matrix, register, TECH_VERSIONS | Repo awal bukan Git; lockfile disertakan tetapi tidak di-commit/push |
| 01 | Batas sumber/audit | preserved | Dokumen asli utuh | docs/AUDIT_GAPS | Tidak mengklaim audit ulang Tylko |
| 02 | Identitas/token/font/gambar | implemented demo | Screenshot desktop/mobile | globals.css, ASSETS | Logo/foto/GLB usaha asli blocked |
| 03.1 | Shell/nav/mobile drilldown/Escape/focus | implemented | E2E menu dan dialog | Store/Modal; browser tests | Taxonomy semua lini usaha belum tersedia |
| 03.2 | Badge/currency/market | partial | Badge cart/wishlist aktual, IDR | API session/cart/wishlist | Locale/market switch/tax wilayah pending |
| 04.1 | Hero/nilai/kategori/rail/warna/editorial/4 langkah/gift/sustainability/showroom/footer | implemented adapted | Screenshot 360–1440 | Store home | Hero video blocked aset; tidak membuat kontrol video palsu |
| 04.2 | Recently viewed/cards | partial | Local draft/history; API wishlist | Recent/ProductVisual | Alternate photos, swatch per kartu, carousel swipe/edge dan recommendation engine pending |
| 04.3 | Home CMS/creator/testimonial | partial | Public pages editable admin | page records | Seluruh blok home belum CMS; review/creator asli blocked, tidak dikarang |
| 05 | Search debounce/cancel/clear/empty/error/URL | implemented core | E2E empty/focus; query API | /search, Store | Recent query consent, typo tolerance pending |
| 06.1 | Catalog combined filters/sort/chips/reset/count | implemented | Filter URL survive reload | /catalog, browser tests | Multi-select facets dan seluruh lini usaha pending |
| 06.2 | Pagination/cache/SEO | partial | Offset server; append dedupe | /catalog | Load-more URL/scroll restoration, normalized cache, scalable SQL search pending |
| 07.1 | Canonical mm/rules/controls/storage | implemented demo | Bounds/step/span/drawer/material tests | packages/domain | Toleransi/joint/ketebalan/safety manufaktur blocked |
| 07.2 | Geometri/material/base/back/compartments | partial | SVG/Three dari config | ProductVisual, Scene3D | Door-open animation, cable holes, per-shelf editor, dekorasi pending |
| 07.3 | Quote server/hash/version/expiry | implemented | Integration & E2E checkout | quote/cartItem/order | Price book/tax produksi blocked |
| 07.4 | Save/restore/name/undo/redo/reset/share | implemented core | Equality restore, conflict, browser save | design/share records | Cross-device auth blocked; explicit duplicate UI pending |
| 07.5 | Lazy 3D/orbit/zoom/disposal/fallback | implemented procedural | Canvas dan 2D switch; WebGL failure test | Scene3D/browser tests | Photoreal GLB, 3D ruler, device GPU matrix pending |
| 08 | Sofa graph/material/armrest/accessories | partial | Graph overlap/disconnection/width tests | domain/sofa UI | Full module taxonomy, refined footprint, connector/armrest production rules blocked |
| 09.1 | Guest cart/quantity/remove/save/snapshots | implemented | E2E dan owner checks | cartItem/quote/order | Dedicated duplicate/edit-in-place UI pending |
| 09.2 | Auth/account/session | partial sandbox | Cookie sessions/ownership/logout | sessions/profile/account | Auth provider, verified email/social, address book, deletion, cross-device merge blocked/pending |
| 09.3 | Checkout review/contact/shipping/assembly/tax | implemented sandbox | E2E create order/paid | /checkout, /checkout/preview | Actual region/SLA/tax/delivery/invoice template blocked |
| 09.4 | Payment/signature/idempotency/transaction | implemented sandbox | Duplicate/amount/terminal/rollback tests | events/idempotency/order | Live provider/refunds/reconciliation/automatic expiration/outbox blocked/pending |
| 09.5 | Coupon | partial sandbox | DEMO10 one-use tested | redemption | Coupon CRUD, global limits/expiry/stacking policies pending |
| 10 | Inspiration/creator/gallery/review | partial | Concept page linked to product | /inspirasi, CMS | Review moderation/verified purchase/filter, hotspot/lightbox/creator pending; real photos blocked |
| 11.1 | Samples | partial | SKU/quote/cart | sample product/domain | Inventory/limits/eligibility/fulfillment pending |
| 11.2 | Gift card ledger | implemented sandbox core | Hash issuance/reserve/release/dedup/no-negative tests | giftcard/giftLedger | Email/recovery/refunds/business validity/admin ledger UI pending |
| 11.3 | B2B | partial | Persisted validated application/admin list | b2b, /pro | Approval/tiers/project dashboard/3D asset access pending |
| 11.4 | Showroom | blocked actual business data | Clearly unconfirmed page | /showroom CMS | Address/hours/services/photos from owner; no invented booking |
| 11.5 | Special collection/audio | deferred | Honest availability page | /kolaborasi | Portfolio relevance unconfirmed |
| 12.1 | Support | implemented basic | Persisted ticket/order ownership/admin status | ticket records | Attachment scanning/message thread/external delivery pending |
| 12.2 | Newsletter/footer/legal | partial | Consent required/unsubscribe tested | consent, footer/CMS | Email worker and approved policies blocked |
| 13 | Motion/dialog/reduced motion | partial | Native dialog and CSS rules | Store/globals.css | Promo timer/video/carousel/reveal matrix pending |
| 14 | Responsive/a11y | partial | Five widths, screenshots, automated axe | tests/browser, VERIFICATION | Real screen reader, 200% browser zoom, iOS keyboard/safe areas, cross-browser manual QA pending |
| 15 | Stable compatible stack/lockfile/checks | implemented | Exact versions; typecheck/lint/test/build | package, lockfile, TECH_VERSIONS | Update bot/CI release automation pending |
| 16 | Next/Nest/PostgreSQL modular backend | partial | Persistent PGlite local e2e | apps/web, apps/api, packages/domain | PostgreSQL external adapter, worker/queue, further component decomposition, typed OpenAPI pending |
| 17 | Model/owner/version/money/snapshots | partial | SQL JSONB/PK/index/prepared queries/transaction | db.ts/service.ts | Normalized tables/FKs/all entities/retention pending |
| 18 | REST/errors/permission/idempotency | implemented core | Integration/browser tests | RUNBOOK endpoints | OpenAPI/distributed rate limiter/nonce CSP/production security audit pending |
| 19.1 | Price/BOM/lead time | partial demo | Integer cost breakdown/job specs | calculatePrice/production | Cut list, real material/labor/overhead/capacity/calendar blocked |
| 19.2 | Admin catalog/CMS/orders/support/audit | partial | Role rejection/audited updates tested | /admin/audit | Materials/rules/pricebooks/shipping/returns/reviews/B2B approval/staff roles pending |
| 20.1 | SEO/assets/performance/security | partial | SSR shell/catalog/product, WebP/local fonts/lazy 3D/headers | page.tsx/Next config | Production canonical/hreflang/schema/sitemap/CWV field data/security/load audits pending; robots disallow sandbox |
| 20.2 | Backup/restore/operations | partial | Snapshot restoration test passed | backup.ts/backup.test/RUNBOOK | Scheduling/encryption/alerts/metrics/outbox/staging/live infrastructure pending |
| 21 | Acceptance/QA | partial | Actual checks in VERIFICATION | tests & screenshots | Full acceptance not claimed; untested states stay pending |
| 22 | Audit gaps | preserved | Original and verbatim copy | AUDIT_GAPS | All Tylko audit gaps remain unverified |
| 23 | Report/run/versions/evidence | implemented | Documents delivered | README/VERIFICATION/matrix/register | Public deployment unavailable; local preview only |

## Fase

A: fondasi sandbox tersedia; normalisasi produksi pending. B: katalog/core pages tersedia; CMS home/creator/review partial. C: storage/quote/save/3D tersedia untuk rules demo, approval pabrik blocked. D: commerce sandbox/admin dasar tersedia, live auth/payment blocked. E: sofa/sample/gift/B2B minimum partial. F: pemeriksaan representatif dijalankan; hardening dan release produksi belum selesai.

Tidak ada fitur lanjutan yang dinyatakan selesai hanya karena tombol atau halaman ada. File REQUIREMENT_REGISTER mempertahankan seluruh bullet sumber untuk pengembangan lanjutan.

## Pembaruan audit dan UI — 18 Oktober 2026

Status terkini melengkapi tabel baseline di atas; rincian audit: `docs/REFERENCE_REVISION_03.md`.

| ID | Requirement | Implemented | Verified | Evidence | Remaining work |
|---|---|---|---|---|---|
| 03.1 | Navigasi bergambar | Panel editorial desktop dan menu mobile bertingkat | Mobile drilldown/Escape; inspeksi desktop | Store/catalog-menu | Taksonomi usaha lengkap |
| 04.1 | Hero media dan hierarki | Slideshow 3 adegan, pause, reduced motion, intro ringkas dan keluarga produk | Pemilihan adegan, screenshot lima lebar | CampaignHero/StudioHome | Video kampanye asli |
| 04.2 | Rail/cards/recent | Scroll-snap, panah edge, keyboard, native touch scroll, riwayat bergambar, swatch dan foto/diagram | Rail keyboard, status ujung awal, warna → konfigurator | ProductRail/ProductCard/tests | Uji gesture pada perangkat fisik, fotografi tiap varian, recommendation engine |
| 07.2 | Galeri/preview | Foto konsep terpisah dari rancangan aktif; lantai dan bayangan 3D | Galeri mempertahankan warna, 3D/fallback | Store/Scene3D | GLB fotorealistis, detail manufaktur/dekorasi |
| 10 | Hotspot inspirasi | Hotspot interior menuju rancangan produk terkait | Buka hotspot dan periksa tujuan | RoomStory/browser test | CMS galeri, creator dan review nyata |
| 13 | Motion | Crossfade hero yang dapat dijeda, entrance satu kali, interaksi kontrol | Reduced motion, keyboard, axe | 12 browser tests | Profil frame timing dan pengujian perangkat fisik |

Verifikasi akhir revisi: 12/12 browser tests lulus (47,2 detik), TypeScript/ESLint lulus, build produksi Next.js lulus. Tidak mengubah status layanan produksi yang masih blocked/pending.
