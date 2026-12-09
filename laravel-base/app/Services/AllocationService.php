<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Delivery;
use App\Models\Employee;
use App\Models\EmployeeAllocation;
use Illuminate\Support\Facades\DB;

class AllocationService
{
    /**
     * Create one allocation entry for an employee on a date, then create/refresh
     * pending Delivery rows for every active customer assigned to them.
     * Shared by the admin's manual "Add Allocation" form and the daily
     * auto-allocation command, so both stay in sync with the same behavior.
     */
    public function allocateEmployee(
        Employee $employee,
        string $date,
        float $cowLiters,
        float $buffaloLiters,
        ?int $createdBy = null,
        ?string $note = null,
    ): array {
        return DB::transaction(function () use ($employee, $date, $cowLiters, $buffaloLiters, $createdBy, $note) {
            $totalLiters = $cowLiters + $buffaloLiters;

            $allocation = EmployeeAllocation::create([
                'employee_id'      => $employee->id,
                'allocation_date'  => $date,
                'allocated_liters' => $totalLiters,
                'cow_liters'       => $cowLiters,
                'buffalo_liters'   => $buffaloLiters,
                'allocated_at'     => now(),
                'note'             => $note,
                'created_by'       => $createdBy,
            ]);

            $customers = Customer::where('employee_id', $employee->id)
                ->where('account_status', 'active')->get();

            $deliveriesCreated = 0;

            foreach ($customers as $customer) {
                $existing = Delivery::where('customer_id', $customer->id)
                    ->where('delivery_date', $date)
                    ->first();

                $totalCustomerLiters = $customer->cow_liters + $customer->buffalo_liters;

                if (!$existing) {
                    Delivery::create([
                        'customer_id'      => $customer->id,
                        'employee_id'      => $employee->id,
                        'delivery_date'    => $date,
                        'allocated_liters' => $totalCustomerLiters,
                        'cow_liters'       => $customer->cow_liters,
                        'buffalo_liters'   => $customer->buffalo_liters,
                        'status'           => 'pending',
                    ]);
                    $deliveriesCreated++;
                } elseif ($existing->status === 'pending') {
                    $existing->update([
                        'employee_id'      => $employee->id,
                        'allocated_liters' => $totalCustomerLiters,
                        'cow_liters'       => $customer->cow_liters,
                        'buffalo_liters'   => $customer->buffalo_liters,
                    ]);
                }
            }

            return [
                'allocation'         => $allocation,
                'customers'          => $customers->count(),
                'deliveries_created' => $deliveriesCreated,
                'no_customers'       => $customers->count() === 0,
            ];
        });
    }
}
