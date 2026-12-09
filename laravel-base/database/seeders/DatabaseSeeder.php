<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\Employee;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Admin
        $admin = User::create([
            'name' => 'Admin User',
            'email' => 'admin@nitindugdhalay.com',
            'phone' => '9876543210',
            'password' => Hash::make('password123'),
            'role' => 'admin',
            'status' => 'active',
        ]);

        // System settings
        DB::table('system_settings')->insert([
            ['key' => 'milk_rate_per_liter', 'value' => '60', 'group' => 'billing', 'description' => 'Default milk rate per liter (INR)', 'created_at' => now(), 'updated_at' => now()],
            ['key' => 'bill_due_days', 'value' => '10', 'group' => 'billing', 'description' => 'Days after month end before bill is due', 'created_at' => now(), 'updated_at' => now()],
            ['key' => 'reminder_days_before', 'value' => '2', 'group' => 'notifications', 'description' => 'Days before due to send reminder', 'created_at' => now(), 'updated_at' => now()],
            ['key' => 'company_name', 'value' => 'Nitin Dugdhalay', 'group' => 'general', 'description' => 'Company name', 'created_at' => now(), 'updated_at' => now()],
            ['key' => 'company_phone', 'value' => '9876543210', 'group' => 'general', 'description' => 'Company contact number', 'created_at' => now(), 'updated_at' => now()],
        ]);

        // Demo employee
        $empUser = User::create([
            'name' => 'Raju Delivery',
            'email' => 'raju@nitindugdhalay.com',
            'phone' => '9123456789',
            'password' => Hash::make('password123'),
            'role' => 'employee',
            'status' => 'active',
        ]);

        $employee = Employee::create([
            'user_id' => $empUser->id,
            'employee_code' => 'EMP0001',
            'address' => '12, Main Street, Pune',
            'joining_date' => now()->subMonths(6),
        ]);

        // Demo customers
        $customerData = [
            ['name' => 'Suresh Kumar', 'email' => 'suresh@example.com', 'phone' => '9111111111', 'liters' => 2.0],
            ['name' => 'Priya Sharma', 'email' => 'priya@example.com', 'phone' => '9222222222', 'liters' => 1.5],
            ['name' => 'Amit Patel', 'email' => 'amit@example.com', 'phone' => '9333333333', 'liters' => 1.0],
        ];

        foreach ($customerData as $data) {
            $cUser = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'],
                'password' => Hash::make('password123'),
                'role' => 'customer',
                'status' => 'active',
            ]);

            Customer::create([
                'user_id' => $cUser->id,
                'address' => 'Sample Address, Pune',
                'employee_id' => $employee->id,
                'daily_liters' => $data['liters'],
                'account_status' => 'active',
            ]);
        }

        $this->command->info('Demo data seeded successfully!');
        $this->command->info('Admin: admin@nitindugdhalay.com / password123');
        $this->command->info('Employee: raju@nitindugdhalay.com / password123');
        $this->command->info('Customer: suresh@example.com / password123');
    }
}
