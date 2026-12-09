<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bills', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained('customers')->onDelete('cascade');
            $table->string('billing_month', 7); // YYYY-MM
            $table->decimal('total_liters', 10, 2)->default(0);
            $table->decimal('rate_per_liter', 8, 2);
            $table->decimal('subtotal', 10, 2)->default(0);
            $table->decimal('adjustments', 10, 2)->default(0); // positive=extra, negative=discount
            $table->decimal('total_amount', 10, 2)->default(0);
            $table->decimal('previous_due', 10, 2)->default(0);
            $table->decimal('grand_total', 10, 2)->default(0);
            $table->decimal('paid_amount', 10, 2)->default(0);
            $table->decimal('outstanding_balance', 10, 2)->default(0);
            $table->date('due_date')->nullable();
            $table->enum('status', ['draft', 'generated', 'sent', 'partially_paid', 'paid'])->default('draft');
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['customer_id', 'billing_month']);
            $table->index(['billing_month', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bills');
    }
};
