<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Delivery;
use App\Models\Employee;
use App\Models\EmployeeAllocation;
use App\Services\AllocationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AllocationController extends Controller
{
    public function __construct(private AllocationService $allocationService) {}

    public function index(Request $request): JsonResponse
    {
        $date = $request->date ?? today()->toDateString();

        $employees = Employee::with([
            'user',
            'allocations' => fn($q) => $q->whereDate('allocation_date', $date)->orderBy('created_at'),
        ])->whereHas('user', fn($q) => $q->where('status', 'active'))
            ->get()
            ->map(function (Employee $emp) use ($date) {

                $currentEntries = $emp->allocations->filter(
                    fn($a) => \Carbon\Carbon::parse($a->created_at)->toDateString() === $date
                );
                $previousEntries = $emp->allocations->filter(
                    fn($a) => \Carbon\Carbon::parse($a->created_at)->toDateString() !== $date
                );

                $totalCow     = $currentEntries->sum('cow_liters');
                $totalBuffalo = $currentEntries->sum('buffalo_liters');
                $totalAllocated = $currentEntries->sum('allocated_liters');

                $deliveries = Delivery::where('employee_id', $emp->id)
                    ->whereDate('delivery_date', $date);

                $mapEntry = fn($a) => [
                    'id'             => $a->id,
                    'liters'         => $a->allocated_liters,
                    'cow_liters'     => $a->cow_liters,
                    'buffalo_liters' => $a->buffalo_liters,
                    'note'           => $a->note,
                    'allocated_at'   => $a->allocated_at,
                    'created_at'     => $a->created_at,
                ];

                return [
                    'employee_id'          => $emp->id,
                    'employee_name'        => $emp->user->name,
                    'employee_code'        => $emp->employee_code,
                    'allocated_liters'     => $totalAllocated,
                    'allocated_cow'        => $totalCow,
                    'allocated_buffalo'    => $totalBuffalo,
                    'allocation_entries'   => $currentEntries->map($mapEntry)->values(),
                    'previous_entries'     => $previousEntries->map($mapEntry)->values(),
                    'delivered_liters'     => (clone $deliveries)->where('status', 'completed')->sum('delivered_liters'),
                    'delivered_cow'        => (clone $deliveries)->where('status', 'completed')->sum('delivered_cow_liters'),
                    'delivered_buffalo'    => (clone $deliveries)->where('status', 'completed')->sum('delivered_buffalo_liters'),
                    'pending_deliveries'   => (clone $deliveries)->where('status', 'pending')->count(),
                    'completed_deliveries' => (clone $deliveries)->where('status', 'completed')->count(),
                    'total_customers'      => $emp->customers()->count(),
                ];
            });

        return response()->json(['date' => $date, 'employees' => $employees]);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'allocations'                    => 'required|array|min:1',
            'allocations.*.employee_id'      => 'required|exists:employees,id',
            'allocations.*.cow_liters'       => 'required|numeric|min:0',
            'allocations.*.buffalo_liters'   => 'required|numeric|min:0',
            'allocations.*.note'             => 'nullable|string|max:255',
            'date'                           => 'required|date',
        ]);

        // At least one type must be non-zero per entry
        foreach ($request->allocations as $item) {
            if (($item['cow_liters'] + $item['buffalo_liters']) <= 0) {
                return response()->json([
                    'message' => 'Each allocation must have at least some cow or buffalo liters.',
                ], 422);
            }
        }

        $results = [];

        foreach ($request->allocations as $item) {
            $employee = Employee::findOrFail($item['employee_id']);

            $outcome = $this->allocationService->allocateEmployee(
                $employee,
                $request->date,
                (float) $item['cow_liters'],
                (float) $item['buffalo_liters'],
                auth()->id(),
                $item['note'] ?? null,
            );

            $totalToday = EmployeeAllocation::where('employee_id', $item['employee_id'])
                ->whereDate('allocation_date', $request->date)
                ->sum('allocated_liters');

            ActivityLog::record('create', 'allocation', $outcome['allocation']->id);

            $results[] = [
                'allocation'         => $outcome['allocation'],
                'total_today'        => $totalToday,
                'customers'          => $outcome['customers'],
                'deliveries_created' => $outcome['deliveries_created'],
                'no_customers'       => $outcome['no_customers'],
            ];
        }

        $noCustomerEmployees = array_filter($results, fn($r) => $r['no_customers']);
        $message = 'Allocation added successfully.';
        if (count($noCustomerEmployees) > 0) {
            $message .= ' Warning: some employees have no customers assigned — go to Lines & Customers to set up employee assignments.';
        }

        return response()->json([
            'message' => $message,
            'data'    => $results,
            'has_setup_warning' => count($noCustomerEmployees) > 0,
        ]);
    }

    public function update(Request $request, EmployeeAllocation $allocation): JsonResponse
    {
        $request->validate([
            'cow_liters'     => 'required|numeric|min:0',
            'buffalo_liters' => 'required|numeric|min:0',
            'note'           => 'nullable|string|max:255',
        ]);

        $cow     = (float) $request->cow_liters;
        $buffalo = (float) $request->buffalo_liters;

        if (($cow + $buffalo) <= 0) {
            return response()->json(['message' => 'Total must be greater than zero.'], 422);
        }

        $allocation->update([
            'cow_liters'       => $cow,
            'buffalo_liters'   => $buffalo,
            'allocated_liters' => $cow + $buffalo,
            'note'             => $request->note ?? $allocation->note,
        ]);

        ActivityLog::record('update', 'allocation', $allocation->id);

        return response()->json([
            'message'    => 'Allocation entry updated.',
            'allocation' => $allocation->fresh(),
        ]);
    }

    public function destroy(EmployeeAllocation $allocation): JsonResponse
    {
        $allocation->delete();
        return response()->json(['message' => 'Allocation entry removed.']);
    }

    public function distributionStatus(Request $request): JsonResponse
    {
        $date = $request->date ?? today()->toDateString();

        $summary = Delivery::whereDate('delivery_date', $date)
            ->selectRaw('
                status,
                COUNT(*) as count,
                SUM(allocated_liters) as total_allocated,
                SUM(delivered_liters) as total_delivered,
                SUM(delivered_cow_liters) as total_cow_delivered,
                SUM(delivered_buffalo_liters) as total_buffalo_delivered
            ')
            ->groupBy('status')
            ->get();

        return response()->json(['date' => $date, 'summary' => $summary]);
    }

    /**
     * POST /admin/allocations/bulk — allocate the same litres to employees for every day in a date range
     * (e.g. the 1st to the 30th). Allocations add up, so by default days that already have an allocation
     * for that employee are skipped; set add_on_top to add anyway.
     */
    public function bulkStore(Request $request): JsonResponse
    {
        $request->validate([
            'start_date'                   => 'required|date',
            'end_date'                     => 'required|date|after_or_equal:start_date',
            'add_on_top'                   => 'nullable|boolean',
            'allocations'                  => 'required|array|min:1',
            'allocations.*.employee_id'    => 'required|exists:employees,id',
            'allocations.*.cow_liters'     => 'required|numeric|min:0',
            'allocations.*.buffalo_liters' => 'required|numeric|min:0',
            'allocations.*.note'           => 'nullable|string|max:255',
        ]);

        $start = \Carbon\Carbon::parse($request->start_date)->startOfDay();
        $end   = \Carbon\Carbon::parse($request->end_date)->startOfDay();
        $days  = $start->diffInDays($end) + 1;
        if ($days > 62) {
            return response()->json(['message' => 'Choose at most 62 days at a time.'], 422);
        }
        $items = array_values(array_filter($request->allocations, fn ($i) => ((float) $i['cow_liters'] + (float) $i['buffalo_liters']) > 0));
        if (! $items) {
            return response()->json(['message' => 'Enter cow or buffalo litres for at least one employee.'], 422);
        }

        $addOnTop = $request->boolean('add_on_top');
        $created = 0; $skipped = 0; $deliveries = 0; $noCustomers = [];

        for ($date = $start->copy(); $date->lte($end); $date->addDay()) {
            $d = $date->toDateString();
            foreach ($items as $item) {
                $employee = Employee::findOrFail($item['employee_id']);
                if (! $addOnTop && EmployeeAllocation::where('employee_id', $employee->id)->whereDate('allocation_date', $d)->exists()) {
                    $skipped++;
                    continue;
                }
                $outcome = $this->allocationService->allocateEmployee(
                    $employee, $d, (float) $item['cow_liters'], (float) $item['buffalo_liters'],
                    auth()->id(), $item['note'] ?? null,
                );
                $created++;
                $deliveries += $outcome['deliveries_created'];
                if ($outcome['no_customers']) $noCustomers[$employee->id] = $employee->user?->name ?? $employee->employee_code;
            }
        }

        ActivityLog::record('create', 'allocation_bulk', 0, [
            'from' => $start->toDateString(), 'to' => $end->toDateString(), 'created' => $created, 'skipped' => $skipped,
        ]);

        return response()->json([
            'message'            => "Allocated {$created} employee-day(s) from {$start->format('d M')} to {$end->format('d M Y')}.",
            'days'               => $days,
            'created'            => $created,
            'skipped'            => $skipped,
            'deliveries_created' => $deliveries,
            'no_customers'       => array_values($noCustomers),
        ]);
    }
}
