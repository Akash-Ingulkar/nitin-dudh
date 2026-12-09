<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Extra products (ghee, paneer, curd…) a customer takes on a given day; billed monthly
        Schema::create('product_sales', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained('customers')->onDelete('cascade');
            $table->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->string('product_name');                 // snapshot, so old bills stay correct if the product changes
            $table->string('unit', 30);                     // snapshot, e.g. "500 ml"
            $table->decimal('quantity', 8, 2);              // number of packs/units
            $table->decimal('unit_price', 10, 2);           // price per unit at the time of sale
            $table->decimal('amount', 10, 2);               // quantity × unit_price
            $table->date('sale_date');
            $table->foreignId('employee_id')->nullable()->constrained('employees')->nullOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('notes', 255)->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['customer_id', 'sale_date']);
            $table->index('sale_date');
        });

        Schema::table('bills', function (Blueprint $table) {
            $table->decimal('products_amount', 10, 2)->default(0)->after('buffalo_subtotal');
        });
    }

    public function down(): void
    {
        Schema::table('bills', function (Blueprint $table) {
            $table->dropColumn('products_amount');
        });
        Schema::dropIfExists('product_sales');
    }
};
