@echo off
setlocal
cd /d "%~dp0"
set "LJ_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if exist "%LJ_NODE%" goto run
set "LJ_NODE=node"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js tidak ditemukan. Instal Node.js 24 LTS lalu coba lagi.
  pause
  exit /b 1
)
:run
if not exist "node_modules\next\dist\bin\next" (
  echo Dependency belum terpasang. Jalankan pnpm install terlebih dahulu.
  pause
  exit /b 1
)
echo Menjalankan Lancar Jaya...
echo Setelah muncul Ready, buka http://localhost:3000
echo Biarkan jendela ini tetap terbuka selama menggunakan website.
"%LJ_NODE%" scripts\dev.mjs
echo Server berhenti. Jika ada error, lihat pesan di atas.
pause
