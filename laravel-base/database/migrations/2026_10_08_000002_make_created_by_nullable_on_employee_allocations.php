<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** Allows the daily auto-allocation command (no logged-in admin) to create
     *  rows without a creator. Raw SQL — doctrine/dbal isn't installed, so
     *  Blueprint::change() isn't available (mirrors 2024_01_02_000001's approach). */
    public function up(): void
    {
        DB::statement('ALTER TABLE employee_allocations MODIFY created_by BIGINT UNSIGNED NULL');
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE employee_allocations MODIFY created_by BIGINT UNSIGNED NOT NULL');
    }
};
