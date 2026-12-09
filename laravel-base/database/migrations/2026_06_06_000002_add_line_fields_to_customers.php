<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->foreignId('line_id')->nullable()->after('employee_id')
                ->constrained('delivery_lines')->nullOnDelete();
            $table->unsignedSmallInteger('sequence_no')->nullable()->after('line_id');
        });
    }

    public function down(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->dropForeign(['line_id']);
            $table->dropColumn(['line_id', 'sequence_no']);
        });
    }
};
