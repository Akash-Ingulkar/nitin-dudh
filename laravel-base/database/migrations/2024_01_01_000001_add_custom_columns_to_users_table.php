<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('phone', 15)->nullable()->after('email');
            $table->enum('role', ['admin', 'employee', 'customer'])->default('customer')->after('password');
            $table->enum('status', ['active', 'inactive'])->default('active')->after('role');
            $table->string('fcm_token')->nullable()->after('status');
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['phone', 'role', 'status', 'fcm_token', 'deleted_at']);
        });
    }
};
