<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Extend payments table
        Schema::table('payments', function (Blueprint $table) {
            $table->string('payment_photo')->nullable()->after('receipt_url');
            $table->unsignedBigInteger('collected_by_employee_id')->nullable()->after('recorded_by');
            $table->foreign('collected_by_employee_id')->references('id')->on('employees')->nullOnDelete();
        });

        // Extend payment_method enum to include 'online'
        DB::statement("ALTER TABLE payments MODIFY COLUMN payment_method ENUM('cash','upi','bank_transfer','online') NOT NULL DEFAULT 'cash'");

        // OTP store for employee bill collection
        Schema::create('employee_otps', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained('employees')->cascadeOnDelete();
            $table->string('otp', 6);
            $table->string('purpose')->default('bill_collection');
            $table->timestamp('expires_at');
            $table->timestamp('used_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('employee_otps');
        Schema::table('payments', function (Blueprint $table) {
            $table->dropForeign(['collected_by_employee_id']);
            $table->dropColumn(['payment_photo', 'collected_by_employee_id']);
        });
        DB::statement("ALTER TABLE payments MODIFY COLUMN payment_method ENUM('cash','upi','bank_transfer') NOT NULL DEFAULT 'cash'");
    }
};
