<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\EmployeeAllocation;
use App\Models\MilkReturnRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReturnMilkController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = MilkReturnRequest::with(['employee.user', 'reviewer'])
            ->orderByDesc('created_at');

        if ($request->status) {
            $query->where('status', $request->status);
        }

        if ($request->date) {
            $query->whereDate('allocation_date', $request->date);
        }

        return response()->json($query->get());
    }

    /** Aggregated report of approved milk returns, grouped by employee. */
    public function report(Request $request): JsonResponse
    {
        $from = $request->from ?? today()->startOfMonth()->toDateString();
        $to   = $request->to   ?? today()->toDateString();

        $query = MilkReturnRequest::with(['employee.user'])
            ->where('status', 'approved')
            ->whereBetween('allocation_date', [$from, $to]);

        if ($request->employee_id) {
            $query->where('employee_id', $request->employee_id);
        }

        $requests = $query->orderByDesc('allocation_date')->get();

        $summary = [
            'total_requests' => $requests->count(),
            'total_liters'   => round($requests->sum('total_liters'), 2),
            'total_cow'      => round($requests->sum('cow_liters'), 2),
            'total_buffalo'  => round($requests->sum('buffalo_liters'), 2),
        ];

        $byEmployee = $requests->groupBy('employee_id')->map(function ($group) {
            $emp = $group->first()->employee;
            return [
                'employee_id'    => $emp->id,
                'employee_name'  => $emp->user->name,
                'employee_code'  => $emp->employee_code,
                'total_liters'   => round($group->sum('total_liters'), 2),
                'cow_liters'     => round($group->sum('cow_liters'), 2),
                'buffalo_liters' => round($group->sum('buffalo_liters'), 2),
                'count'          => $group->count(),
            ];
        })->sortByDesc('total_liters')->values();

        $requestRows = $requests->map(fn ($r) => [
            'id'              => $r->id,
            'allocation_date' => $r->allocation_date->format('Y-m-d'),
            'cow_liters'      => $r->cow_liters,
            'buffalo_liters'  => $r->buffalo_liters,
            'total_liters'    => $r->total_liters,
            'reason'          => $r->reason,
            'employee'        => [
                'id'   => $r->employee->id,
                'name' => $r->employee->user->name,
                'code' => $r->employee->employee_code,
            ],
        ])->values();

        return response()->json([
            'from'        => $from,
            'to'          => $to,
            'summary'     => $summary,
            'by_employee' => $byEmployee,
            'requests'    => $requestRows,
        ]);
    }

    public function approve(Request $request, MilkReturnRequest $returnRequest): JsonResponse
    {
        if ($returnRequest->status !== 'pending') {
            return response()->json(['message' => 'This request has already been reviewed.'], 422);
        }

        $request->validate(['admin_note' => 'nullable|string|max:255']);

        return DB::transaction(function () use ($request, $returnRequest) {
            $allocation = EmployeeAllocation::create([
                'employee_id'      => $returnRequest->employee_id,
                'allocation_date'  => $returnRequest->allocation_date,
                'allocated_liters' => -$returnRequest->total_liters,
                'cow_liters'       => -$returnRequest->cow_liters,
                'buffalo_liters'   => -$returnRequest->buffalo_liters,
                'allocated_at'     => now(),
                'note'             => 'Milk returned by employee'
                    . ($returnRequest->reason ? ' - ' . $returnRequest->reason : ''),
                'created_by'       => auth()->id(),
            ]);

            $returnRequest->update([
                'status'               => 'approved',
                'reviewed_by'          => auth()->id(),
                'reviewed_at'          => now(),
                'admin_note'           => $request->admin_note,
                'return_allocation_id' => $allocation->id,
            ]);

            ActivityLog::record('approve', 'milk_return_request', $returnRequest->id);

            return response()->json([
                'message' => 'Return request approved.',
                'data'    => $returnRequest->fresh(['employee.user', 'reviewer']),
            ]);
        });
    }

    public function reject(Request $request, MilkReturnRequest $returnRequest): JsonResponse
    {
        if ($returnRequest->status !== 'pending') {
            return response()->json(['message' => 'This request has already been reviewed.'], 422);
        }

        $request->validate(['admin_note' => 'nullable|string|max:255']);

        $returnRequest->update([
            'status'      => 'rejected',
            'reviewed_by' => auth()->id(),
            'reviewed_at' => now(),
            'admin_note'  => $request->admin_note,
        ]);

        ActivityLog::record('reject', 'milk_return_request', $returnRequest->id);

        return response()->json([
            'message' => 'Return request rejected.',
            'data'    => $returnRequest->fresh(['employee.user', 'reviewer']),
        ]);
    }
}
