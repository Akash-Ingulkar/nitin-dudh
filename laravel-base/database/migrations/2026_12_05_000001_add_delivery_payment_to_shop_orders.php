<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Online orders: the admin assigns an order to a delivery employee, who delivers it and records
 * how it was paid — cash, online (UPI) or, for an existing line customer, added to the monthly bill.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('shop_orders', function (Blueprint $table) {
            $table->foreignId('employee_id')->nullable()->after('customer_id')->constrained('employees')->nullOnDelete();
            $table->timestamp('assigned_at')->nullable()->after('employee_id');
            $table->enum('payment_mode', ['cash', 'online', 'monthly_bill'])->nullable()->after('status');
            $table->decimal('paid_amount', 10, 2)->nullable()->after('payment_mode');
            $table->string('payment_ref', 100)->nullable()->after('paid_amount');        // UPI UTR / transaction id
            $table->string('payment_screenshot')->nullable()->after('payment_ref');
            $table->timestamp('delivered_at')->nullable()->after('payment_screenshot');
            $table->foreignId('delivered_by')->nullable()->after('delivered_at')->constrained('users')->nullOnDelete();

            $table->index(['employee_id', 'status']);
        });

        // Items added to a monthly bill from an online order — so they can be removed if the order is reverted
        Schema::table('product_sales', function (Blueprint $table) {
            $table->foreignId('shop_order_id')->nullable()->after('employee_id')->constrained('shop_orders')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('product_sales', function (Blueprint $table) {
            $table->dropConstrainedForeignId('shop_order_id');
        });
        Schema::table('shop_orders', function (Blueprint $table) {
            $table->dropIndex(['employee_id', 'status']);
            $table->dropConstrainedForeignId('employee_id');
            $table->dropConstrainedForeignId('delivered_by');
            $table->dropColumn(['assigned_at', 'payment_mode', 'paid_amount', 'payment_ref', 'payment_screenshot', 'delivered_at']);
        });
    }
};
