<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** `image` may now hold an external photo link, which can be longer than 255 chars */
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->string('image', 1000)->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->string('image')->nullable()->change();
        });
    }
};
