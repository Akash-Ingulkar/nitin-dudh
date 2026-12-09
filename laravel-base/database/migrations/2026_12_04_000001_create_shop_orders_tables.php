<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Product orders placed by visitors from the home page shop (cart → checkout). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shop_orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_no', 20)->unique();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete(); // matched by phone, if a customer
            $table->string('customer_name', 100);
            $table->string('phone', 15);
            $table->string('address', 400);
            $table->date('delivery_date')->nullable();
            $table->string('notes', 500)->nullable();
            $table->decimal('total', 10, 2);
            $table->enum('status', ['new', 'confirmed', 'delivered', 'cancelled'])->default('new');
            $table->string('admin_note', 255)->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
        });

        Schema::create('shop_order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shop_order_id')->constrained('shop_orders')->cascadeOnDelete();
            $table->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->string('product_name');
            $table->string('unit', 30);
            $table->decimal('price', 10, 2);
            $table->unsignedSmallInteger('quantity');
            $table->decimal('amount', 10, 2);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('shop_order_items');
        Schema::dropIfExists('shop_orders');
    }
};
