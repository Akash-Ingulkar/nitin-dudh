# Deploying Nitin Dugdhalay to a VPS (Nginx + SSH)

Same idea as `DEPLOYMENT.md`: one Laravel app serves the API (`/api/*`)
and the built React frontend for every other route. This version is for
a VPS you SSH into directly, with Nginx + PHP-FPM + MySQL already
installed.

Replace these placeholders throughout: `YOUR_USER`, `YOUR_HOST` (IP or
hostname), `YOUR_DOMAIN`, `/var/www/shivtoran` (your target path).

## 0. What's already built (on this PC)

Already done for you in this repo:
- `frontend` built and copied into `laravel-base/public/assets`,
  `laravel-base/public/skodash`, and `laravel-base/resources/views/spa.blade.php`
  (via `.\build-deploy.ps1`)
- `laravel-base/vendor` installed for production (`composer install --no-dev --optimize-autoloader`)

So `laravel-base/` is ready to upload as-is. Re-run `.\build-deploy.ps1`
any time you change frontend code, and re-run composer install if you
change `composer.json`.

## 1. Package the app for transfer

From `E:\Nitin Dugdhalay`, in Git Bash (or WSL):

```bash
cd /e/Nitin Dugdhalay
tar --exclude='laravel-base/.env' \
    --exclude='laravel-base/storage/logs/*' \
    --exclude='laravel-base/storage/framework/cache/*' \
    --exclude='laravel-base/storage/framework/sessions/*' \
    --exclude='laravel-base/storage/framework/views/*' \
    --exclude='laravel-base/tests' \
    -czf nitin-dugdhalay-deploy.tar.gz laravel-base
```

## 2. Upload it

```bash
scp nitin-dugdhalay-deploy.tar.gz YOUR_USER@YOUR_HOST:/tmp/
```

(If you'd rather sync incrementally on future deploys, install rsync —
e.g. via WSL — and use
`rsync -avz --exclude='.env' --exclude='storage/logs' laravel-base/ YOUR_USER@YOUR_HOST:/var/www/shivtoran/`
instead of steps 1–3.)

## 3. Extract it on the server

```bash
ssh YOUR_USER@YOUR_HOST
sudo mkdir -p /var/www/shivtoran
sudo tar -xzf /tmp/nitin-dugdhalay-deploy.tar.gz -C /var/www/shivtoran --strip-components=1
cd /var/www/shivtoran
rm /tmp/nitin-dugdhalay-deploy.tar.gz
```

## 4. Create `.env` on the server

```bash
cp .env.example .env
nano .env
```

Set at least:

```env
APP_NAME="Nitin Dugdhalay"
APP_ENV=production
APP_KEY=                # fill in step 5
APP_DEBUG=false
APP_URL=https://YOUR_DOMAIN

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=nitin_dugdhalay_db
DB_USERNAME=shivtoran_user
DB_PASSWORD=your-db-password

SESSION_DRIVER=database
SESSION_DOMAIN=YOUR_DOMAIN
SANCTUM_STATEFUL_DOMAINS=YOUR_DOMAIN
```

Create the database and user first if they don't exist yet:

```bash
mysql -u root -p -e "CREATE DATABASE nitin_dugdhalay_db; \
  CREATE USER 'shivtoran_user'@'localhost' IDENTIFIED BY 'your-db-password'; \
  GRANT ALL PRIVILEGES ON nitin_dugdhalay_db.* TO 'shivtoran_user'@'localhost'; \
  FLUSH PRIVILEGES;"
```

## 5. Laravel setup commands

```bash
cd /var/www/shivtoran
php artisan key:generate
php artisan migrate --force
php artisan db:seed --force   # only on first deploy, if you want demo data
php artisan storage:link
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

## 6. Permissions

```bash
sudo chown -R www-data:www-data /var/www/shivtoran
sudo find /var/www/shivtoran -type d -exec chmod 775 {} \;
sudo find /var/www/shivtoran -type f -exec chmod 664 {} \;
sudo chmod -R 775 storage bootstrap/cache
```

(Use whatever user your Nginx/PHP-FPM pool actually runs as instead of
`www-data` if it's different — check `ps aux | grep php-fpm`.)

## 7. Nginx server block

Create `/etc/nginx/sites-available/shivtoran`:

```nginx
server {
    listen 80;
    server_name YOUR_DOMAIN;
    root /var/www/shivtoran/public;

    add_header X-Frame-Options "SAMEORIGIN";
    add_header X-Content-Type-Options "nosniff";

    index index.php;

    charset utf-8;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location = /favicon.ico { access_log off; log_not_found off; }
    location = /robots.txt  { access_log off; log_not_found off; }

    error_page 404 /index.php;

    location ~ \.php$ {
        fastcgi_pass unix:/run/php/php8.2-fpm.sock;   # match your PHP-FPM socket
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
    }

    location ~ /\.(?!well-known).* {
        deny all;
    }

    client_max_body_size 20M;
}
```

Enable it and reload:

```bash
sudo ln -s /etc/nginx/sites-available/shivtoran /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

Then point `YOUR_DOMAIN`'s DNS A record at `YOUR_HOST`'s IP if you
haven't already.

## 8. HTTPS (recommended)

```bash
sudo apt install certbot python3-certbot-nginx   # if not already installed
sudo certbot --nginx -d YOUR_DOMAIN
```

Certbot edits the Nginx config to add the SSL block and sets up
auto-renewal.

## 9. Scheduled jobs (cron)

This app has two scheduled commands (`routes/console.php`):
`bills:generate` (1st of month) and `reminders:send` (daily 9am). Wire
up Laravel's scheduler once with a single cron entry:

```bash
crontab -e
```

Add:

```
* * * * * cd /var/www/shivtoran && php artisan schedule:run >> /dev/null 2>&1
```

## 10. Re-deploying after future changes

- Frontend/UI changes → on your PC: `.\build-deploy.ps1`, then re-upload
  `laravel-base/public/assets`, `laravel-base/public/skodash`, and
  `laravel-base/resources/views/spa.blade.php`.
- Backend changes → re-upload changed PHP files, then on the server:
  `php artisan migrate --force` (if there are new migrations) and
  `php artisan config:cache route:cache view:cache`.
- If you set up `rsync` (step 2 alternative), re-deploys become a single
  command instead of re-packaging a tarball each time.
