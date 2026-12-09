<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Unguessable token for the customer's "view invoice" link (sent by email, opens without login) */
    public function up(): void
    {
        Schema::table('bills', function (Blueprint $table) {
            $table->string('public_token', 64)->nullable()->unique()->after('notes');
            $table->timestamp('emailed_at')->nullable()->after('public_token');
        });
    }

    public function down(): void
    {
        Schema::table('bills', function (Blueprint $table) {
            $table->dropColumn(['public_token', 'emailed_at']);
        });
    }
};
