<?php

namespace App\Http\Controllers\Employee;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Delivery;
use App\Models\MilkReturnRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReturnMilkController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $employee = $request->user()->employee;

        $requests = $employee->returnRequests()
            ->orderByDesc('created_at')
            ->limit(20)
            ->get();

        return response()->json($requests);
    }

    public function store(Request $request): JsonResponse
    {
        $employee = $request->user()->employee;
        $date     = today()->toDateString();

        $request->validate([
            'cow_liters'     => 'required|numeric|min:0',
            'buffalo_liters' => 'required|numeric|min:0',
            'reason'         => 'nullable|string|max:255',
        ]);

        $cow     = (float) $request->cow_liters;
        $buffalo = (float) $request->buffalo_liters;

        if (($cow + $buffalo) <= 0) {
            return response()->json(['message' => 'Enter a return quantity greater than zero.'], 422);
        }

        [$remainingCow, $remainingBuffalo] = $this->remainingStock($employee, $date);

        if ($cow > $remainingCow || $buffalo > $remainingBuffalo) {
            return response()->json([
                'message' => "Return quantity exceeds remaining stock (Cow: {$remainingCow} L, Buffalo: {$remainingBuffalo} L).",
            ], 422);
        }

        $returnRequest = MilkReturnRequest::create([
            'employee_id'     => $employee->id,
            'allocation_date' => $date,
            'cow_liters'      => $cow,
            'buffalo_liters'  => $buffalo,
            'total_liters'    => $cow + $buffalo,
            'reason'          => $request->reason,
            'status'          => 'pending',
        ]);

        ActivityLog::record('create', 'milk_return_request', $returnRequest->id);

        return response()->json($returnRequest, 201);
    }

    /**
     * Returns [remaining_cow, remaining_buffalo] for an employee on a date,
     * after deducting completed deliveries and already-pending return requests.
     */
    private function remainingStock($employee, string $date): array
    {
        $allocCow     = $employee->allocations()->whereDate('allocation_date', $date)->sum('cow_liters');
        $allocBuffalo = $employee->allocations()->whereDate('allocation_date', $date)->sum('buffalo_liters');

        $deliveredCow     = Delivery::where('employee_id', $employee->id)
            ->whereDate('delivery_date', $date)->where('status', 'completed')->sum('delivered_cow_liters');
        $deliveredBuffalo = Delivery::where('employee_id', $employee->id)
            ->whereDate('delivery_date', $date)->where('status', 'completed')->sum('delivered_buffalo_liters');

        $pendingCow     = $employee->returnRequests()
            ->whereDate('allocation_date', $date)->where('status', 'pending')->sum('cow_liters');
        $pendingBuffalo = $employee->returnRequests()
            ->whereDate('allocation_date', $date)->where('status', 'pending')->sum('buffalo_liters');

        return [
            round($allocCow - $deliveredCow - $pendingCow, 2),
            round($allocBuffalo - $deliveredBuffalo - $pendingBuffalo, 2),
        ];
    }
}
