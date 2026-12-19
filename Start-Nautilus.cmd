@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 24.12 or later before running Nautilus.
  pause
  exit /b 1
)
if not exist "dist\index.html" (
  echo Source checkout detected. Run pnpm install and pnpm build or use the Nautilus-v1.0.0.zip release bundle.
  pause
  exit /b 1
)
set PORT=4173
echo Open http://127.0.0.1:4173 after the server starts.
echo Close this window to stop Nautilus.
node apps/server/index.mjs
if errorlevel 1 pause
