<?php

namespace App\Http\Controllers\Employee;

use App\Http\Controllers\Controller;
use App\Models\Delivery;
use App\Models\MilkReturnRequest;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DeliveryController extends Controller
{
    public function __construct(private NotificationService $notificationService) {}

    public function allocation(Request $request): JsonResponse
    {
        $employee = $request->user()->employee;

        if (!$employee) {
            return response()->json(['message' => 'Employee profile not found for this account.'], 404);
        }

        $date = $request->date ?? today()->toDateString();

        $statusOrder = ['pending' => 0, 'failed' => 1, 'completed' => 2];

        $deliveries = Delivery::with(['customer.user'])
            ->where('employee_id', $employee->id)
            ->whereDate('delivery_date', $date)
            ->get()
            ->sortBy(fn($d) => [
                $statusOrder[$d->status] ?? 3,
                $d->customer?->sequence_no ?? 9999,
            ])
            ->values();

        // Per-type allocation totals from admin allocation entries
        $hasAllocation = $employee->allocations()->whereDate('allocation_date', $date)->exists();
        $allocCow     = $employee->allocations()->whereDate('allocation_date', $date)->sum('cow_liters');
        $allocBuffalo = $employee->allocations()->whereDate('allocation_date', $date)->sum('buffalo_liters');
        $totalAllocated = $allocCow + $allocBuffalo;

        // Fall back to delivery-level sums only if no allocation entry exists yet
        if (!$hasAllocation) {
            $allocCow     = $deliveries->sum('cow_liters');
            $allocBuffalo = $deliveries->sum('buffalo_liters');
            $totalAllocated = $allocCow + $allocBuffalo;
        }

        $deliveredCow     = $deliveries->where('status', 'completed')->sum('delivered_cow_liters');
        $deliveredBuffalo = $deliveries->where('status', 'completed')->sum('delivered_buffalo_liters');
        $delivered        = $deliveredCow + $deliveredBuffalo;

        $returnRequests = MilkReturnRequest::where('employee_id', $employee->id)
            ->whereDate('allocation_date', $date)
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'date'               => $date,
            'allocated_liters'   => $totalAllocated,
            'allocated_cow'      => $allocCow,
            'allocated_buffalo'  => $allocBuffalo,
            'delivered_liters'   => $delivered,
            'delivered_cow'      => $deliveredCow,
            'delivered_buffalo'  => $deliveredBuffalo,
            'remaining_liters'   => max(0, $totalAllocated - $delivered),
            'remaining_cow'      => max(0, $allocCow - $deliveredCow),
            'remaining_buffalo'  => max(0, $allocBuffalo - $deliveredBuffalo),
            'total_customers'    => $deliveries->count(),
            'completed_deliveries' => $deliveries->where('status', 'completed')->count(),
            'pending_deliveries'   => $deliveries->where('status', 'pending')->count(),
            'deliveries'         => $deliveries,
            'return_requests'    => $returnRequests,
        ]);
    }

    public function markDelivered(Request $request, Delivery $delivery): JsonResponse
    {
        $employee = $request->user()->employee;

        if ($delivery->employee_id !== $employee->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $request->validate([
            'delivered_cow_liters'     => 'required|numeric|min:0',
            'delivered_buffalo_liters' => 'required|numeric|min:0',
            'notes'                    => 'nullable|string',
        ]);

        $cowInput     = (float) $request->delivered_cow_liters;
        $buffaloInput = (float) $request->delivered_buffalo_liters;

        if (($cowInput + $buffaloInput) <= 0) {
            return response()->json(['message' => 'At least some cow or buffalo liters must be delivered.'], 422);
        }

        if ($delivery->status === 'completed') {
            return response()->json(['message' => 'Delivery already marked as completed.'], 422);
        }

        $date = $delivery->delivery_date->toDateString();

        // ── Per-type stock check ─────────────────────────────────────────────
        [$remainingCow, $remainingBuffalo] = $this->remainingStock($employee, $date);

        if ($cowInput > $remainingCow) {
            return response()->json([
                'message'           => "Cannot deliver {$cowInput} L cow — only {$remainingCow} L cow remaining in allocation.",
                'remaining_cow'     => $remainingCow,
                'remaining_buffalo' => $remainingBuffalo,
            ], 422);
        }
        if ($buffaloInput > $remainingBuffalo) {
            return response()->json([
                'message'           => "Cannot deliver {$buffaloInput} L buffalo — only {$remainingBuffalo} L buffalo remaining in allocation.",
                'remaining_cow'     => $remainingCow,
                'remaining_buffalo' => $remainingBuffalo,
            ], 422);
        }
        // ────────────────────────────────────────────────────────────────────

        $delivery->update([
            'delivered_cow_liters'     => $cowInput,
            'delivered_buffalo_liters' => $buffaloInput,
            'delivered_liters'         => $cowInput + $buffaloInput,
            'status'                   => 'completed',
            'delivered_at'             => now(),
            'notes'                    => $request->notes,
        ]);

        $this->notificationService->notifyDeliveryComplete($delivery);

        return response()->json($delivery->fresh(['customer.user']));
    }

    public function markFailed(Request $request, Delivery $delivery): JsonResponse
    {
        $employee = $request->user()->employee;

        if ($delivery->employee_id !== $employee->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $request->validate(['notes' => 'required|string']);

        $delivery->update(['status' => 'failed', 'notes' => $request->notes]);

        return response()->json($delivery->fresh());
    }

    public function update(Request $request, Delivery $delivery): JsonResponse
    {
        $employee = $request->user()->employee;

        if ($delivery->employee_id !== $employee->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        if (!$delivery->delivery_date->isToday()) {
            return response()->json(['message' => "Only today's deliveries can be edited."], 422);
        }

        $request->validate([
            'delivered_cow_liters'     => 'sometimes|numeric|min:0',
            'delivered_buffalo_liters' => 'sometimes|numeric|min:0',
            'notes'                    => 'nullable|string',
            'reopen'                   => 'sometimes|boolean',
        ]);

        if ($request->boolean('reopen') && $delivery->status === 'failed') {
            $delivery->update(['status' => 'pending', 'notes' => null]);
            return response()->json($delivery->fresh(['customer.user']));
        }

        $fields = ['notes' => $request->notes];

        if ($delivery->status === 'completed'
            && ($request->has('delivered_cow_liters') || $request->has('delivered_buffalo_liters'))) {

            $newCow     = (float) $request->input('delivered_cow_liters',     $delivery->delivered_cow_liters);
            $newBuffalo = (float) $request->input('delivered_buffalo_liters', $delivery->delivered_buffalo_liters);
            $date       = $delivery->delivery_date->toDateString();

            // Stock check excluding the current delivery's already-recorded amount
            [$remainingCow, $remainingBuffalo] = $this->remainingStock($employee, $date, $delivery->id);

            if ($newCow > $remainingCow) {
                return response()->json([
                    'message' => "Cannot set {$newCow} L cow — only {$remainingCow} L cow available.",
                ], 422);
            }
            if ($newBuffalo > $remainingBuffalo) {
                return response()->json([
                    'message' => "Cannot set {$newBuffalo} L buffalo — only {$remainingBuffalo} L buffalo available.",
                ], 422);
            }

            $fields['delivered_cow_liters']     = $newCow;
            $fields['delivered_buffalo_liters'] = $newBuffalo;
            $fields['delivered_liters']         = $newCow + $newBuffalo;
        }

        $delivery->update($fields);

        return response()->json($delivery->fresh(['customer.user']));
    }

    public function customers(Request $request): JsonResponse
    {
        $employee  = $request->user()->employee;

        $customers = $employee->customers()
            ->with(['user', 'line'])
            ->orderBy('line_id')
            ->orderBy('sequence_no')
            ->get();

        $lines = $customers->groupBy('line_id')->map(function ($group) {
            $line = $group->first()->line;
            return [
                'line_id'   => $line?->id,
                'line_name' => $line?->name ?? 'No Line',
                'customers' => $group->map(fn ($c) => [
                    'id'             => $c->id,
                    'name'           => $c->user?->name,
                    'phone'          => $c->user?->phone,
                    'email'          => $c->user?->email,
                    'address'        => $c->address,
                    'line_id'        => $c->line_id,
                    'sequence_no'    => $c->sequence_no,
                    'cow_liters'     => (float) ($c->cow_liters ?? 0),
                    'buffalo_liters' => (float) ($c->buffalo_liters ?? 0),
                    'daily_liters'   => (float) ($c->daily_liters ?? 0),
                    'account_status' => $c->account_status,
                    'notes'          => $c->notes,
                    'latitude'       => $c->latitude !== null ? (float) $c->latitude : null,
                    'longitude'      => $c->longitude !== null ? (float) $c->longitude : null,
                    'location_url'   => $c->location_url,
                ])->values(),
            ];
        })->values();

        return response()->json([
            'total' => $customers->count(),
            'lines' => $lines,
        ]);
    }

    public function todaySummary(Request $request): JsonResponse
    {
        $employee = $request->user()->employee;

        return response()->json([
            'name'                 => $request->user()->name,
            'date'                 => today()->toDateString(),
            'deliveries_completed' => $employee->deliveries()->today()->completed()->count(),
            'deliveries_pending'   => $employee->deliveries()->today()->pending()->count(),
            'liters_delivered'     => $employee->deliveries()->today()->completed()->sum('delivered_liters'),
            'cow_delivered'        => $employee->deliveries()->today()->completed()->sum('delivered_cow_liters'),
            'buffalo_delivered'    => $employee->deliveries()->today()->completed()->sum('delivered_buffalo_liters'),
        ]);
    }

    /**
     * Returns [remaining_cow, remaining_buffalo] for an employee on a date.
     * Optionally excludes a specific delivery ID from the "already delivered" sum.
     */
    private function remainingStock($employee, string $date, ?int $excludeDeliveryId = null): array
    {
        $allocCow     = $employee->allocations()->whereDate('allocation_date', $date)->sum('cow_liters');
        $allocBuffalo = $employee->allocations()->whereDate('allocation_date', $date)->sum('buffalo_liters');

        $q = Delivery::where('employee_id', $employee->id)
            ->whereDate('delivery_date', $date)
            ->where('status', 'completed');

        if ($excludeDeliveryId) {
            $q->where('id', '!=', $excludeDeliveryId);
        }

        $deliveredCow     = (clone $q)->sum('delivered_cow_liters');
        $deliveredBuffalo = (clone $q)->sum('delivered_buffalo_liters');

        return [
            round($allocCow - $deliveredCow, 2),
            round($allocBuffalo - $deliveredBuffalo, 2),
        ];
    }
}
