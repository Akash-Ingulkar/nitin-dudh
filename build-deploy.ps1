# Builds the React frontend and copies it into the Laravel app so the whole
# project can be deployed as a single Laravel site (Laravel serves /api/*,
# the built React app is served for every other route via resources/views/spa.blade.php).
#
# Usage: run from the project root -> .\build-deploy.ps1

$ErrorActionPreference = "Stop"

$root      = $PSScriptRoot
$frontend  = Join-Path $root "frontend"
$laravel   = Join-Path $root "laravel-base"
$public    = Join-Path $laravel "public"
$views     = Join-Path $laravel "resources\views"

Write-Host "==> Building frontend (npm run build)..." -ForegroundColor Cyan
Push-Location $frontend
npm run build
Pop-Location

# ── Copy hashed JS/CSS assets ────────────────────────────────────────────
$distAssets   = Join-Path $frontend "dist\assets"
$publicAssets = Join-Path $public "assets"
if (Test-Path $publicAssets) { Remove-Item -Recurse -Force $publicAssets }
Copy-Item -Recurse $distAssets $publicAssets
Write-Host "==> Copied dist/assets -> laravel-base/public/assets" -ForegroundColor Green

# ── Copy skodash theme assets ────────────────────────────────────────────
$distSkodash   = Join-Path $frontend "dist\skodash"
$publicSkodash = Join-Path $public "skodash"
if (Test-Path $publicSkodash) { Remove-Item -Recurse -Force $publicSkodash }
Copy-Item -Recurse $distSkodash $publicSkodash
Write-Host "==> Copied dist/skodash -> laravel-base/public/skodash" -ForegroundColor Green

# ── Turn the built index.html into a Blade view ──────────────────────────
$indexHtml = Get-Content (Join-Path $frontend "dist\index.html") -Raw
$indexHtml = $indexHtml -replace '@', '@@'   # escape Blade directives
Set-Content -Path (Join-Path $views "spa.blade.php") -Value $indexHtml -NoNewline
Write-Host "==> Wrote laravel-base/resources/views/spa.blade.php" -ForegroundColor Green

Write-Host ""
Write-Host "Done. Upload the 'laravel-base' folder to your server (see DEPLOYMENT.md)." -ForegroundColor Yellow
