# Deploying Nitin Dugdhalay to cPanel Shared Hosting

This project is deployed as **one Laravel app**: Laravel serves the API
(`/api/*`) and also serves the built React app for every other route.
That keeps everything on one domain, so no CORS/Sanctum cross-domain config
is needed and the frontend's `/api` calls just work.

## 1. Build the frontend (on your PC)

```powershell
cd e:\Nitin Dugdhalay
.\build-deploy.ps1
```

This runs `npm run build` in `frontend/` and copies the result into
`laravel-base/public/assets`, `laravel-base/public/skodash`, and
`laravel-base/resources/views/spa.blade.php`.

## 2. Prepare the Laravel app for production (on your PC)

```powershell
cd e:\Nitin Dugdhalay\laravel-base
composer install --no-dev --optimize-autoloader
copy .env.example .env.production   # then edit values, see step 4
```

> If your hosting plan has no SSH/Composer access, run `composer install`
> locally (PHP version must match the server's, e.g. 8.2) and upload the
> resulting `vendor/` folder along with everything else.

## 3. Upload files

Upload the entire `laravel-base/` folder to your hosting account, e.g. to
`/home/<cpanel-user>/shivtoran/` — **outside** `public_html`.

Do **not** upload: `node_modules`, `.git`, `frontend/` (not needed on the server).

## 4. Point your domain at `laravel-base/public`

**Option A — cPanel lets you change the document root** (Domains →
your domain → Document Root):
Set it to `/home/<cpanel-user>/shivtoran/laravel-base/public`. Done.

**Option B — document root is locked to `public_html`**:
1. Copy the **contents** of `laravel-base/public/` into `public_html/`
   (index.php, .htaccess, favicon.ico, robots.txt, `assets/`, `skodash/`).
2. Edit `public_html/index.php` and change every `__DIR__.'/..'` reference
   (the maintenance check, autoload, and bootstrap/app.php) to point into
   your app folder instead, e.g.:
   ```php
   if (file_exists($maintenance = __DIR__.'/../shivtoran/laravel-base/storage/framework/maintenance.php')) {
       require $maintenance;
   }

   require __DIR__.'/../shivtoran/laravel-base/vendor/autoload.php';
   $app = require_once __DIR__.'/../shivtoran/laravel-base/bootstrap/app.php';
   ```

## 5. Configure `.env` on the server

Create `laravel-base/.env` (not committed) with production values:

```env
APP_NAME="Nitin Dugdhalay"
APP_ENV=production
APP_KEY=                # fill in step 6
APP_DEBUG=false
APP_URL=https://yourdomain.com

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=cpaneluser_shivtoran
DB_USERNAME=cpaneluser_shivtoran
DB_PASSWORD=your-db-password

SESSION_DRIVER=database
SESSION_DOMAIN=yourdomain.com
SANCTUM_STATEFUL_DOMAINS=yourdomain.com
```

Create the MySQL database and user via **cPanel → MySQL Database Wizard**,
and add the user to the database with all privileges.

## 6. Run setup commands (cPanel Terminal or SSH)

```bash
cd ~/shivtoran/laravel-base
php artisan key:generate
php artisan migrate --force
php artisan storage:link
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

If your plan has **no terminal access**, you can run these once via
`php artisan` through cPanel's "Cron Jobs" page (add a one-time cron that
runs the command, then delete it), or use a hosting-provided "Setup PHP App"
SSH terminal if available.

## 7. Permissions

Make sure these are writable by the web server:

```bash
chmod -R 775 storage bootstrap/cache
```

## 8. Re-deploying after future changes

- Frontend/UI changes → run `.\build-deploy.ps1` again, re-upload the
  changed `public/assets`, `public/skodash`, and
  `resources/views/spa.blade.php`.
- Backend changes → re-upload changed PHP files, then re-run
  `php artisan migrate --force` (if there are new migrations) and
  `php artisan config:cache route:cache view:cache`.
