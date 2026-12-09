#!/usr/bin/env bash
# Runs every time the codespace starts: launch the API (8000) and the website (5174) in the background.
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export XDEBUG_MODE=off

# First boot: setup.sh is still installing packages — it will call this script itself when done.
if [ ! -d "$ROOT/laravel-base/vendor" ] || [ ! -d "$ROOT/frontend/node_modules" ] || [ ! -f "$ROOT/laravel-base/.env" ]; then
  echo "Setup still running; the app will start when it finishes."
  exit 0
fi

pkill -f "artisan serve" 2>/dev/null || true
pkill -f "vite" 2>/dev/null || true

cd "$ROOT/laravel-base"
setsid nohup php artisan serve --host=0.0.0.0 --port=8000 > /tmp/api.log 2>&1 < /dev/null &

cd "$ROOT/frontend"
setsid nohup npm run dev -- --host 0.0.0.0 --port 5174 --strictPort > /tmp/web.log 2>&1 < /dev/null &

echo "▶ API log: /tmp/api.log   ▶ Website log: /tmp/web.log"
echo "▶ Open the PORTS tab → 'Nitin Dugdhalay app' (5174) → globe icon."
