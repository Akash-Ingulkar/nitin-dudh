<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // ── customers: replace daily_liters with per-type subscription ──────
        Schema::table('customers', function (Blueprint $table) {
            $table->decimal('cow_liters', 8, 2)->default(0)->after('daily_liters');
            $table->decimal('buffalo_liters', 8, 2)->default(0)->after('cow_liters');
        });

        // ── employee_allocations: track per-type allocation ──────────────────
        Schema::table('employee_allocations', function (Blueprint $table) {
            $table->decimal('cow_liters', 8, 2)->default(0)->after('allocated_liters');
            $table->decimal('buffalo_liters', 8, 2)->default(0)->after('cow_liters');
        });

        // ── deliveries: per-type subscription + per-type delivery ───────────
        Schema::table('deliveries', function (Blueprint $table) {
            $table->decimal('cow_liters', 8, 2)->default(0)->after('allocated_liters');
            $table->decimal('buffalo_liters', 8, 2)->default(0)->after('cow_liters');
            $table->decimal('delivered_cow_liters', 8, 2)->default(0)->after('delivered_liters');
            $table->decimal('delivered_buffalo_liters', 8, 2)->default(0)->after('delivered_cow_liters');
        });

        // ── bills: per-type totals and rates ────────────────────────────────
        Schema::table('bills', function (Blueprint $table) {
            $table->decimal('cow_liters', 10, 2)->default(0)->after('total_liters');
            $table->decimal('buffalo_liters', 10, 2)->default(0)->after('cow_liters');
            $table->decimal('cow_rate', 8, 2)->default(0)->after('rate_per_liter');
            $table->decimal('buffalo_rate', 8, 2)->default(0)->after('cow_rate');
            $table->decimal('cow_subtotal', 10, 2)->default(0)->after('subtotal');
            $table->decimal('buffalo_subtotal', 10, 2)->default(0)->after('cow_subtotal');
        });
    }

    public function down(): void
    {
        Schema::table('customers', fn($t) => $t->dropColumn(['cow_liters', 'buffalo_liters']));
        Schema::table('employee_allocations', fn($t) => $t->dropColumn(['cow_liters', 'buffalo_liters']));
        Schema::table('deliveries', fn($t) => $t->dropColumn(['cow_liters', 'buffalo_liters', 'delivered_cow_liters', 'delivered_buffalo_liters']));
        Schema::table('bills', fn($t) => $t->dropColumn(['cow_liters', 'buffalo_liters', 'cow_rate', 'buffalo_rate', 'cow_subtotal', 'buffalo_subtotal']));
    }
};
