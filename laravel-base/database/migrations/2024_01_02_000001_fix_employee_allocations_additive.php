<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Step 1: Add a plain index on employee_id first so MySQL FK is still satisfied
        // after we drop the composite unique index that was covering it.
        Schema::table('employee_allocations', function (Blueprint $table) {
            $table->index('employee_id', 'ea_employee_id_idx');
        });

        // Step 2: Drop the unique constraint via raw SQL (Laravel's dropUnique fails in this case)
        DB::statement('ALTER TABLE employee_allocations DROP INDEX employee_allocations_employee_id_allocation_date_unique');

        // Step 3: Add new columns
        Schema::table('employee_allocations', function (Blueprint $table) {
            $table->timestamp('allocated_at')->nullable()->after('allocated_liters');
            $table->string('note', 255)->nullable()->after('allocated_at');
        });
    }

    public function down(): void
    {
        Schema::table('employee_allocations', function (Blueprint $table) {
            $table->dropColumn(['allocated_at', 'note']);
            $table->unique(['employee_id', 'allocation_date']);
            $table->dropIndex('ea_employee_id_idx');
        });
    }
};
