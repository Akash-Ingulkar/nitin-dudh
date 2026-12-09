<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Delivery;
use App\Models\DeliveryLine;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class LineController extends Controller
{
    public function index(): JsonResponse
    {
        $lines = DeliveryLine::with(['employee.user', 'customers.user'])
            ->withCount('customers')
            ->orderBy('name')
            ->get();

        return response()->json($lines);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'name'        => 'required|string|max:100|unique:delivery_lines,name',
            'description' => 'nullable|string|max:255',
            'employee_id' => 'nullable|exists:employees,id',
        ]);

        $line = DeliveryLine::create($request->only('name', 'description', 'employee_id'));

        return response()->json($line->load('employee.user'), 201);
    }

    public function update(Request $request, DeliveryLine $line): JsonResponse
    {
        $request->validate([
            'name'        => 'sometimes|string|max:100|unique:delivery_lines,name,' . $line->id,
            'description' => 'nullable|string|max:255',
            'employee_id' => 'nullable|exists:employees,id',
            'is_active'   => 'sometimes|boolean',
        ]);

        $oldEmployeeId = $line->employee_id;
        $line->update($request->only('name', 'description', 'employee_id', 'is_active'));

        // Sync the new employee down to all customers in this line
        if ($request->has('employee_id') && $oldEmployeeId != $line->employee_id) {
            $this->syncCustomerEmployees($line);
        }

        return response()->json($line->load(['employee.user', 'customers.user']));
    }

    public function destroy(DeliveryLine $line): JsonResponse
    {
        // Detach all customers (keep them, just remove from line)
        Customer::where('line_id', $line->id)
            ->update(['line_id' => null, 'sequence_no' => null]);

        $line->delete();

        return response()->json(['message' => 'Line deleted successfully.']);
    }

    /* ── Sync employee from line down to all its customers ── */
    private function syncCustomerEmployees(DeliveryLine $line): void
    {
        Customer::where('line_id', $line->id)
            ->update(['employee_id' => $line->employee_id]);

        if ($line->employee_id) {
            $customerIds = Customer::where('line_id', $line->id)->pluck('id');
            Delivery::whereIn('customer_id', $customerIds)
                ->whereDate('delivery_date', today())
                ->where('status', 'pending')
                ->update(['employee_id' => $line->employee_id]);
        }
    }
}
