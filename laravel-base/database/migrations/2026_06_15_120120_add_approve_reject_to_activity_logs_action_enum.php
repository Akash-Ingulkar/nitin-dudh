<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("ALTER TABLE activity_logs MODIFY action ENUM('create', 'update', 'delete', 'view', 'login', 'logout', 'approve', 'reject') NOT NULL");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE activity_logs MODIFY action ENUM('create', 'update', 'delete', 'view', 'login', 'logout') NOT NULL");
    }
};
