<?php

use App\Http\Controllers\Admin\AllocationController;
use App\Http\Controllers\Admin\LineController;
use App\Http\Controllers\Admin\MilkRateController;
use App\Http\Controllers\Admin\BillingController;
use App\Http\Controllers\Admin\CustomerController;
use App\Http\Controllers\Admin\DeliveryController as AdminDeliveryController;
use App\Http\Controllers\Admin\EmployeeController;
use App\Http\Controllers\Admin\PaymentController;
use App\Http\Controllers\Admin\ProductSaleController as AdminProductSaleController;
use App\Http\Controllers\Employee\ProductSaleController as EmployeeProductSaleController;
use App\Http\Controllers\Employee\ShopOrderController as EmployeeShopOrderController;
use App\Http\Controllers\Admin\ReportController;
use App\Http\Controllers\Admin\ReturnMilkController as AdminReturnMilkController;
use App\Http\Controllers\Admin\SettingsController;
use App\Http\Controllers\Admin\WhatsAppController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Customer\CustomerPortalController;
use App\Http\Controllers\Employee\BillCollectionController;
use App\Http\Controllers\Employee\CustomerController as EmployeeCustomerController;
use App\Http\Controllers\Employee\DeliveryController;
use App\Http\Controllers\Employee\ReturnMilkController as EmployeeReturnMilkController;
use App\Http\Controllers\LandingContentController;
use App\Http\Controllers\LegalContentController;
use App\Http\Controllers\InvoiceController;
use App\Http\Controllers\BrandingController;
use App\Http\Controllers\Admin\ProfileController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ShopOrderController;
use Illuminate\Support\Facades\Route;

// Public routes
Route::post('/auth/login', [AuthController::class, 'login']);
Route::get('/landing-content', [LandingContentController::class, 'show']);
Route::get('/legal-content', [LegalContentController::class, 'show']);
Route::get('/branding', [BrandingController::class, 'show']); // logo, favicon, WhatsApp order number
Route::get('/invoice/{token}', [InvoiceController::class, 'show'])->middleware('throttle:30,1'); // emailed invoice link
Route::post('/invoice/{token}/payment', [InvoiceController::class, 'submitPayment'])->middleware('throttle:6,1'); // customer uploads UPI screenshot from the link
Route::get('/products', [ProductController::class, 'publicIndex']);
Route::post('/shop-orders', [ShopOrderController::class, 'store'])->middleware('throttle:5,1'); // home page shop checkout

// Authenticated routes
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/change-password', [AuthController::class, 'changePassword']);

    // Payment QR code (UPI scanner) — readable by any logged-in user
    Route::get('/payment-qr', [SettingsController::class, 'paymentQr']);

    // ─── Admin Routes ───────────────────────────────────────────────────────
    Route::prefix('admin')->middleware('role:admin')->group(function () {

        // Dashboard & Reports
        Route::get('/dashboard', [ReportController::class, 'dashboard']);
        Route::get('/deliveries', [ReportController::class, 'deliveries']);
        Route::post('/deliveries/bulk-complete', [AdminDeliveryController::class, 'bulkComplete']);
        Route::post('/deliveries/bulk-update', [AdminDeliveryController::class, 'bulkUpdate']);
        Route::put('/deliveries/{delivery}', [AdminDeliveryController::class, 'update']);
        Route::get('/reports/daily', [ReportController::class, 'daily']);
        Route::get('/reports/weekly', [ReportController::class, 'weekly']);
        Route::get('/reports/monthly', [ReportController::class, 'monthly']);
        Route::get('/reports/payment-collection', [ReportController::class, 'paymentCollection']);
        Route::get('/reports/employee', [ReportController::class, 'employeeReport']);
        Route::get('/reports/customer', [ReportController::class, 'customerReport']);
        Route::get('/reports/customer-all', [ReportController::class, 'customerReportAll']);
        Route::get('/reports/delivery-trend', [ReportController::class, 'deliveryTrend']);
        Route::get('/reports/revenue-trend', [ReportController::class, 'revenueTrend']);
        Route::get('/reports/export', [ReportController::class, 'exportExcel']);
        Route::post('/backup', [ReportController::class, 'backup']);

        // Employees
        Route::get('/employees', [EmployeeController::class, 'index']);
        Route::post('/employees', [EmployeeController::class, 'store']);
        Route::get('/employees/{employee}', [EmployeeController::class, 'show']);
        Route::put('/employees/{employee}', [EmployeeController::class, 'update']);
        Route::delete('/employees/{employee}', [EmployeeController::class, 'destroy']);
        Route::patch('/employees/{employee}/toggle-status', [EmployeeController::class, 'toggleStatus']);

        // Customers
        Route::get('/customers', [CustomerController::class, 'index']);
        Route::post('/customers', [CustomerController::class, 'store']);
        Route::get('/customers/sample-csv', [CustomerController::class, 'sampleCsv']);
        Route::post('/customers/import', [CustomerController::class, 'import']);
        Route::get('/customers/{customer}', [CustomerController::class, 'show']);
        Route::put('/customers/{customer}', [CustomerController::class, 'update']);
        Route::delete('/customers/{customer}', [CustomerController::class, 'destroy']);
        Route::patch('/customers/{customer}/reassign', [CustomerController::class, 'reassignEmployee']);

        // Delivery Lines
        Route::get('/lines',           [LineController::class, 'index']);
        Route::post('/lines',          [LineController::class, 'store']);
        Route::put('/lines/{line}',    [LineController::class, 'update']);
        Route::delete('/lines/{line}', [LineController::class, 'destroy']);

        // Milk Rates
        Route::get('/milk-rates',  [MilkRateController::class, 'index']);
        Route::post('/milk-rates', [MilkRateController::class, 'store']);

        // Daily Allocation
        Route::get('/allocations', [AllocationController::class, 'index']);
        Route::post('/allocations', [AllocationController::class, 'store']);
        Route::post('/allocations/bulk', [AllocationController::class, 'bulkStore']);
        Route::put('/allocations/{allocation}', [AllocationController::class, 'update']);
        Route::delete('/allocations/{allocation}', [AllocationController::class, 'destroy']);
        Route::get('/allocations/distribution-status', [AllocationController::class, 'distributionStatus']);

        // Milk Return Requests
        Route::get('/return-requests', [AdminReturnMilkController::class, 'index']);
        Route::get('/return-requests/report', [AdminReturnMilkController::class, 'report']);
        Route::patch('/return-requests/{returnRequest}/approve', [AdminReturnMilkController::class, 'approve']);
        Route::patch('/return-requests/{returnRequest}/reject', [AdminReturnMilkController::class, 'reject']);

        // Billing
        Route::get('/bills', [BillingController::class, 'index']);
        Route::post('/bills/generate', [BillingController::class, 'generateMonthlyBills']);
        Route::get('/bills/pending-dues', [BillingController::class, 'pendingDues']);
        Route::post('/bills/bulk-reminders', [BillingController::class, 'sendBulkReminders']);
        Route::post('/bills/email-invoices', [BillingController::class, 'emailInvoices']);
        Route::post('/bills/{bill}/email', [BillingController::class, 'emailInvoice']);
        Route::get('/bills/{bill}/invoice-link', [BillingController::class, 'invoiceLink']);
        Route::get('/bills/{bill}', [BillingController::class, 'show']);
        Route::patch('/bills/{bill}/adjust', [BillingController::class, 'adjust']);
        Route::post('/bills/{bill}/recalculate', [BillingController::class, 'recalculate']);
        Route::patch('/bills/{bill}/send', [BillingController::class, 'send']);

        // Admin profile + branding (logo, favicon, WhatsApp order number)
        Route::get('/profile',                 [ProfileController::class, 'show']);
        Route::put('/profile',                 [ProfileController::class, 'update']);
        Route::post('/profile/{kind}',         [ProfileController::class, 'upload'])->whereIn('kind', ['logo', 'favicon']);
        Route::delete('/profile/{kind}',       [ProfileController::class, 'remove'])->whereIn('kind', ['logo', 'favicon']);

        // Settings (Notification channels)
        Route::get('/settings',       [SettingsController::class, 'index']);
        Route::post('/settings',      [SettingsController::class, 'save']);
        Route::post('/settings/test', [SettingsController::class, 'test']);

        // Payment QR code (UPI scanner)
        Route::post('/settings/payment-qr',   [SettingsController::class, 'uploadPaymentQr']);
        Route::delete('/settings/payment-qr', [SettingsController::class, 'deletePaymentQr']);

        // WhatsApp actions
        Route::post('/whatsapp/send-bill',       [WhatsAppController::class, 'sendBill']);
        Route::post('/whatsapp/send-reminder',   [WhatsAppController::class, 'sendReminder']);
        Route::post('/whatsapp/bulk-reminders',  [WhatsAppController::class, 'bulkReminders']);
        Route::post('/whatsapp/bulk-send-bills', [WhatsAppController::class, 'bulkSendBills']);

        // Landing page content
        Route::put('/landing-content', [LandingContentController::class, 'update']);

        // Products (dairy product catalogue shown on landing page)
        Route::get('/products',               [ProductController::class, 'index']);

        // Online orders from the home page shop
        Route::get('/shop-orders',            [ShopOrderController::class, 'index']);
        Route::get('/shop-orders/new-count',  [ShopOrderController::class, 'newCount']);
        Route::patch('/shop-orders/{order}',  [ShopOrderController::class, 'update']);
        Route::patch('/shop-orders/{order}/assign', [ShopOrderController::class, 'assign']);
        Route::post('/shop-orders/{order}/deliver', [ShopOrderController::class, 'deliver']);
        Route::post('/products',              [ProductController::class, 'store']);
        Route::post('/products/{product}',    [ProductController::class, 'update']);
        Route::delete('/products/{product}',  [ProductController::class, 'destroy']);

        // Product sales (ghee, paneer… a customer takes on a day; added to the monthly bill)
        Route::get('/product-sales',                  [AdminProductSaleController::class, 'index']);
        Route::post('/product-sales',                 [AdminProductSaleController::class, 'store']);
        Route::delete('/product-sales/{productSale}', [AdminProductSaleController::class, 'destroy']);

        // Legal pages (Terms & Conditions / Privacy Policy)
        Route::put('/legal-content', [LegalContentController::class, 'update']);

        // Payments
        Route::get('/payments', [PaymentController::class, 'index']);
        Route::post('/payments/cash', [PaymentController::class, 'recordCashPayment']);
        Route::get('/payments/upi-qr/{bill}', [PaymentController::class, 'generateUpiQr']);
        Route::patch('/payments/{payment}/verify', [PaymentController::class, 'verifyPayment']);
        Route::get('/payments/{payment}/receipt', [PaymentController::class, 'downloadReceipt']);
        Route::patch('/payments/{payment}/approve', [PaymentController::class, 'approve']);
        Route::patch('/payments/{payment}/reject', [PaymentController::class, 'reject']);
    });

    // ─── Employee Routes ─────────────────────────────────────────────────────
    Route::prefix('employee')->middleware('role:employee')->group(function () {
        Route::get('/allocation', [DeliveryController::class, 'allocation']);
        Route::get('/customers', [DeliveryController::class, 'customers']);
        Route::post('/customers', [EmployeeCustomerController::class, 'store']);
        Route::put('/customers/{customer}', [EmployeeCustomerController::class, 'update']);
        Route::get('/lines', [EmployeeCustomerController::class, 'lines']);
        Route::get('/summary', [DeliveryController::class, 'todaySummary']);
        Route::get('/return-requests', [EmployeeReturnMilkController::class, 'index']);
        Route::post('/return-requests', [EmployeeReturnMilkController::class, 'store']);
        Route::patch('/deliveries/{delivery}/complete', [DeliveryController::class, 'markDelivered']);
        Route::patch('/deliveries/{delivery}/failed', [DeliveryController::class, 'markFailed']);
        Route::put('/deliveries/{delivery}', [DeliveryController::class, 'update']);

        // Bill collection (cash collected by employee, pending admin approval)
        Route::get('/bills', [BillCollectionController::class, 'index']);
        Route::get('/bills/{bill}', [BillCollectionController::class, 'show']);
        Route::post('/bills/{bill}/collect', [BillCollectionController::class, 'collect']);

        // Extra products given to a customer (added to their monthly bill)
        Route::get('/product-sales',                  [EmployeeProductSaleController::class, 'index']);
        Route::post('/product-sales',                 [EmployeeProductSaleController::class, 'store']);
        Route::delete('/product-sales/{productSale}', [EmployeeProductSaleController::class, 'destroy']);

        // Online (home page shop) orders assigned to this employee by the admin
        Route::get('/shop-orders',                   [EmployeeShopOrderController::class, 'index']);
        Route::post('/shop-orders/{order}/deliver',  [EmployeeShopOrderController::class, 'deliver']);
    });

    // ─── Customer Routes ──────────────────────────────────────────────────────
    Route::prefix('customer')->middleware('role:customer')->group(function () {
        Route::get('/dashboard', [CustomerPortalController::class, 'dashboard']);
        Route::get('/deliveries', [CustomerPortalController::class, 'deliveries']);
        Route::get('/bills', [CustomerPortalController::class, 'bills']);
        Route::get('/bills/{bill}', [CustomerPortalController::class, 'billDetail']);
        Route::post('/bills/{bill}/payments', [CustomerPortalController::class, 'submitPayment']);
        Route::get('/payments', [CustomerPortalController::class, 'payments']);
        Route::get('/notifications', [CustomerPortalController::class, 'notifications']);

        // Shop: order products from the customer panel + see own orders
        Route::get('/shop-orders',  [ShopOrderController::class, 'customerIndex']);
        Route::post('/shop-orders', [ShopOrderController::class, 'customerStore'])->middleware('throttle:10,1');
        Route::get('/shop-profile', [ShopOrderController::class, 'customerProfile']);
    });
});
