<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->decimal('default_cow_liters', 8, 2)->default(0)->after('address');
            $table->decimal('default_buffalo_liters', 8, 2)->default(0)->after('default_cow_liters');
        });
    }

    public function down(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->dropColumn(['default_cow_liters', 'default_buffalo_liters']);
        });
    }
};
