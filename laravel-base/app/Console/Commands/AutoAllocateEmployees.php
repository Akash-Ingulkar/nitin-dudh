<?php

namespace App\Console\Commands;

use App\Models\Employee;
use App\Models\EmployeeAllocation;
use App\Services\AllocationService;
use Illuminate\Console\Command;

class AutoAllocateEmployees extends Command
{
    protected $signature = 'allocations:auto-generate {--date= : YYYY-MM-DD, defaults to today}';
    protected $description = "Auto-create each active employee's daily allocation from their default cow/buffalo liters, skipping anyone already allocated (manually or previously) for the day";

    public function handle(AllocationService $allocationService): void
    {
        $date = $this->option('date') ?? today()->toDateString();

        $employees = Employee::with('user')
            ->whereHas('user', fn($q) => $q->where('status', 'active'))
            ->where(function ($q) {
                $q->where('default_cow_liters', '>', 0)
                  ->orWhere('default_buffalo_liters', '>', 0);
            })
            ->get();

        $this->info("Auto-allocating for {$date} — {$employees->count()} employee(s) have a default set.");

        $created = 0;
        $skipped = 0;

        foreach ($employees as $employee) {
            // Never overwrite a day that already has an entry — whether it was
            // added manually by the admin or auto-created on a previous run.
            $alreadyAllocated = EmployeeAllocation::where('employee_id', $employee->id)
                ->whereDate('allocation_date', $date)
                ->exists();

            if ($alreadyAllocated) {
                $skipped++;
                continue;
            }

            $allocationService->allocateEmployee(
                $employee,
                $date,
                (float) $employee->default_cow_liters,
                (float) $employee->default_buffalo_liters,
                null,
                'Auto-allocated from employee default',
            );

            $created++;
        }

        $this->info("✓ Auto-allocation complete: {$created} created, {$skipped} already had an entry.");
    }
}
