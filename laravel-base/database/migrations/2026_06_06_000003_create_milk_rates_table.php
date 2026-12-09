<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('milk_rates', function (Blueprint $table) {
            $table->id();
            $table->enum('type', ['cow', 'buffalo']);
            $table->decimal('rate_per_liter', 8, 2);
            $table->date('effective_from');
            $table->timestamps();

            $table->unique(['type', 'effective_from']);
            $table->index(['type', 'effective_from']);
        });

        // Seed initial rates so billing never returns zero
        DB::table('milk_rates')->insert([
            ['type' => 'cow',     'rate_per_liter' => 50.00, 'effective_from' => '2024-01-01', 'created_at' => now(), 'updated_at' => now()],
            ['type' => 'buffalo', 'rate_per_liter' => 70.00, 'effective_from' => '2024-01-01', 'created_at' => now(), 'updated_at' => now()],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('milk_rates');
    }
};
