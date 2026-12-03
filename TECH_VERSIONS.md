# Versi dan kompatibilitas

Pemeriksaan 2026-10-17 melalui HTTPS registry.npmjs.org (metadata `/nama/latest`) dan dokumentasi resmi. Pin exact dan pnpm-lock.yaml digunakan.

| Dependency | Versi dipilih | Bukti / kompatibilitas |
|---|---|---|
| Node | 24.19.0 | runtime terpasang, LTS; https://nodejs.org/en/about/previous-releases |
| pnpm | 11.25.0 | runtime terpasang |
| Next | 16.4.2 | stable, Node >=20.9; https://nextjs.org/docs/app/getting-started/installation |
| React / React DOM | 19.3.1 | stable, peer Next ^19; https://react.dev/versions |
| TypeScript | 6.0.3 | 7.0.2 terbaru, tetapi typescript-eslint 8.71.2 mensyaratkan <6.1; dipilih stable kompatibel |
| Nest common/core/platform-express | 12.1.3 | Node >=20, peer Nest ^12; https://docs.nestjs.com |
| reflect-metadata / rxjs | 0.2.2 / 7.8.2 | sesuai peer Nest |
| PGlite | 0.5.10 | PostgreSQL embedded untuk sandbox; https://pglite.dev/docs/ |
| Zod | 4.6.7 | validasi network dan domain |
| tsx | 4.23.15 | Node >=18 |
| ESLint / typescript-eslint | 10.13.0 / 8.71.2 | Node 24, TS 6.0 |
| Playwright | 1.64.1 | Node >=20 |
| @types/node/react/react-dom/express | 24.19.2 / 19.3.0 / 19.3.0 / 5.0.6 | cocok runtime |

CSS custom dipilih untuk token desain; Tailwind/Motion tidak diperlukan. Three **0.186.1** dan @types/three **0.186.0** dipasang untuk renderer prosedural lazy-loaded dengan OrbitControls. R3F 9.8.2 diperiksa (React >=19 <19.4), tetapi tidak diperlukan karena lifecycle renderer dikelola langsung. GLB produksi belum tersedia; SVG parametrik adalah fallback. Prettier **3.9.10** dan @axe-core/playwright **4.14.0** diverifikasi melalui registry dan dipasang untuk formatting serta audit aksesibilitas. PostgreSQL eksternal, auth dan payment provider memerlukan konfigurasi lanjutan; tidak disamakan dengan sandbox.

pnpm 11.25.0 adalah package manager bundled yang dipin untuk reproduksibilitas; installer menyebut 12.14.0 tersedia. Tidak mengganti major package manager di tengah instalasi. Semua dependency aplikasi dipin exact; tidak memakai force untuk mengabaikan peer errors. esbuild adalah satu-satunya install script dependency yang diizinkan melalui pnpm-workspace.yaml.
