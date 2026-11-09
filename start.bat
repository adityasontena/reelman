@echo off
echo Starting Hydrilla AI 3D Reel Studio...
cd /d "%~dp0"
where pnpm >nul 2>nul
if %errorlevel% equ 0 (
  pnpm dev --open
) else (
  npm run dev -- --open
)
pause
