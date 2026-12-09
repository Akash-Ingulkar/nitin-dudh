# Nitin Dugdhalay Milk Delivery Management System — Setup Guide

## Project Structure

```
Nitin Dugdhalay/
├── backend/          Laravel 10 REST API
└── frontend/         React 18 + Vite + Tailwind CSS
```

---

## Prerequisites

| Tool        | Version   | Download                              |
|-------------|-----------|---------------------------------------|
| PHP         | 8.1+      | https://windows.php.net/download/     |
| Composer    | Latest    | https://getcomposer.org/              |
| MySQL       | 5.7 / 8.0 | https://dev.mysql.com/downloads/      |
| Node.js     | 18+       | https://nodejs.org/ (already installed) |

---

## Backend Setup (Laravel)

### 1. Install PHP & Composer
Download PHP 8.1+ for Windows and add it to your PATH.
Download and install Composer from https://getcomposer.org/.

### 2. Install dependencies
```bash
cd backend
composer install
```

### 3. Configure environment
```bash
cp .env.example .env
php artisan key:generate
```

Edit `.env` with your MySQL credentials:
```
DB_DATABASE=nitin_dugdhalay_db
DB_USERNAME=root
DB_PASSWORD=your_password
```

### 4. Create database
```sql
CREATE DATABASE nitin_dugdhalay_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 5. Run migrations and seed
```bash
php artisan migrate
php artisan db:seed
```

### 6. Start the server
```bash
php artisan serve
# Runs on http://localhost:8000
```

---

## Frontend Setup (React)

### 1. Install dependencies
```bash
cd frontend
npm install
```

### 2. Start development server
```bash
npm run dev
# Runs on http://localhost:5173
```

### 3. Build for production
```bash
npm run build
```

---

## Demo Login Credentials

| Role     | Email                    | Password      |
|----------|--------------------------|---------------|
| Admin    | admin@nitindugdhalay.com      | password123   |
| Employee | raju@nitindugdhalay.com       | password123   |
| Customer | suresh@example.com       | password123   |

---

## Key Features by Role

### Admin Panel (`/admin`)
- **Dashboard** — Real-time stats, charts (deliveries, revenue, pending dues)
- **Daily Allocation** — Assign milk liters to employees → auto-creates delivery records
- **Employees** — CRUD, toggle active/inactive
- **Customers** — CRUD, reassign employees
- **Billing** — Auto-generate monthly bills, adjust, send, bulk reminders
- **Payments** — Record cash, UPI QR code, verify transactions
- **Reports** — Daily/weekly/monthly analytics + backup

### Employee Portal (`/employee`) — Mobile-first
- **Dashboard** — Today's allocation, progress bar, counts
- **Deliveries** — List with one-tap "Mark Delivered" + actual liters + notes

### Customer Portal (`/customer`) — Mobile-first
- **Home** — Today's delivery status, outstanding balance, delivery person contact
- **Deliveries** — Month-wise delivery history
- **Bills** — Itemized bills with UPI payment link
- **Payments** — Full payment history

---

## API Overview

Base URL: `http://localhost:8000/api`

### Authentication
| Method | Endpoint            | Description         |
|--------|---------------------|---------------------|
| POST   | /auth/login         | Login (all roles)   |
| POST   | /auth/logout        | Logout              |
| GET    | /auth/me            | Get current user    |

All protected routes require: `Authorization: Bearer <token>`

### Admin Routes (prefix: `/admin`)
- Employees, Customers, Allocations, Bills, Payments, Reports

### Employee Routes (prefix: `/employee`)
- Allocation, mark deliveries complete/failed

### Customer Routes (prefix: `/customer`)
- Dashboard, deliveries, bills, payments

---

## Scheduled Tasks (Cron)

Add to server crontab:
```
* * * * * cd /path/to/backend && php artisan schedule:run >> /dev/null 2>&1
```

- **1st of each month at 00:05** — Auto-generate bills
- **Daily at 09:00** — Send payment reminders

---

## External Services (Optional)

| Service          | Config Key            | Purpose                  |
|------------------|-----------------------|--------------------------|
| MSG91            | MSG91_AUTH_KEY        | SMS / WhatsApp           |
| Firebase         | FIREBASE_SERVER_KEY   | Push notifications       |
| Razorpay         | RAZORPAY_KEY_ID       | UPI payment gateway      |
| SMTP             | MAIL_* settings       | Email notifications      |

---

## Deployment Notes

1. Set `APP_ENV=production` and `APP_DEBUG=false` in `.env`
2. Run `php artisan config:cache && php artisan route:cache`
3. Build frontend: `npm run build` — deploy `dist/` to web root
4. Configure Nginx to proxy API calls to Laravel
5. Set up SSL certificate (Let's Encrypt)
