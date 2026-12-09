#!/usr/bin/env bash
# One-time setup when the codespace is created: install packages, write settings, load the database.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

APP_URL="http://localhost:5174"
if [ -n "${CODESPACE_NAME:-}" ]; then
  APP_URL="https://${CODESPACE_NAME}-5174.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}"
fi

echo "▶ Backend packages (composer)…"
cd "$ROOT/laravel-base"
composer install --no-interaction --prefer-dist --no-progress

echo "▶ Backend settings (.env)…"
if [ ! -f .env ]; then
  cat > .env <<EOF
APP_NAME="Nitin Dugdhalay"
APP_ENV=local
APP_KEY=
APP_DEBUG=true
APP_URL=${APP_URL}
FRONTEND_URL=${APP_URL}
APP_TIMEZONE=Asia/Kolkata

LOG_CHANNEL=stack
LOG_LEVEL=debug

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=nitin_dugdhalay_db
DB_USERNAME=root
DB_PASSWORD=codespace

SESSION_DRIVER=file
CACHE_STORE=file
QUEUE_CONNECTION=sync
FILESYSTEM_DISK=local
MAIL_MAILER=log
EOF
  php artisan key:generate --force
fi

echo "▶ Waiting for the database…"
for i in $(seq 1 60); do
  mysqladmin -h 127.0.0.1 -uroot -pcodespace ping --silent && break
  sleep 2
done

echo "▶ Loading the demo database (first time only)…"
HAS=$(mysql -h 127.0.0.1 -uroot -pcodespace -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='nitin_dugdhalay_db' AND table_name='users'")
if [ "$HAS" = "0" ]; then
  mysql -h 127.0.0.1 -uroot -pcodespace nitin_dugdhalay_db < "$ROOT/.devcontainer/database.sql"
fi
php artisan migrate --force
php artisan storage:link || true
mkdir -p storage/app/public/payment_screenshots storage/app/public/shop_order_payments storage/app/public/payment_photos

echo "▶ Frontend packages (npm)…"
cd "$ROOT/frontend"
npm ci --no-audit --no-fund
printf 'VITE_STORAGE_URL=/storage\n' > .env.development.local

echo "✅ Setup finished. Starting the app…"
bash "$ROOT/.devcontainer/start.sh"
