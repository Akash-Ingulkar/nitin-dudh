<?php

namespace App\Http\Controllers\Employee;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Customer;
use App\Models\Delivery;
use App\Models\EmployeeAllocation;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class CustomerController extends Controller
{
    /** Delivery lines belonging to the logged-in employee, for the "Add Customer" form */
    public function lines(Request $request): JsonResponse
    {
        $employee = $request->user()->employee;

        return response()->json($employee->deliveryLines()->where('is_active', true)->get());
    }

    public function store(Request $request): JsonResponse
    {
        $employee = $request->user()->employee;

        $request->validate([
            'name'           => 'required|string|max:255',
            'email'          => 'nullable|string|max:255|unique:users,email',
            'phone'          => 'required|digits:10|unique:users,phone',
            'password'       => 'required|string|min:4',
            'address'        => 'required|string',
            'line_id'        => 'required|exists:delivery_lines,id',
            'sequence_no'    => 'nullable|integer|min:1',
            'cow_liters'     => 'required|numeric|min:0',
            'buffalo_liters' => 'required|numeric|min:0',
            'notes'          => 'nullable|string',
            'latitude'       => 'nullable|numeric|between:-90,90',
            'longitude'      => 'nullable|numeric|between:-180,180',
            'location_url'   => 'nullable|url|max:500',
        ], [
            'email.unique' => 'This email address is already registered.',
            'phone.unique' => 'This phone number is already registered.',
            'phone.digits' => 'Phone number must be exactly 10 digits.',
        ]);

        // Employees can only add customers to their own delivery lines
        if (!$employee->deliveryLines()->where('id', $request->line_id)->exists()) {
            return response()->json(['message' => 'You can only assign customers to your own delivery line.'], 403);
        }

        if (($request->cow_liters + $request->buffalo_liters) <= 0) {
            return response()->json(['message' => 'Customer must subscribe to at least some cow or buffalo milk.'], 422);
        }

        return DB::transaction(function () use ($request, $employee) {
            $user = User::create([
                'name'     => $request->name,
                'email'    => $request->email,
                'phone'    => $request->phone,
                'password' => Hash::make($request->password),
                'role'     => 'customer',
            ]);

            $lineId = $request->line_id;
            $seqNo  = $this->resolveInsertPosition($lineId, $request->sequence_no);
            $this->shiftSequenceUp($lineId, $seqNo);

            $cowLiters     = (float) $request->cow_liters;
            $buffaloLiters = (float) $request->buffalo_liters;

            $customer = Customer::create([
                'user_id'        => $user->id,
                'address'        => $request->address,
                'line_id'        => $lineId,
                'sequence_no'    => $seqNo,
                'employee_id'    => $employee->id,
                'cow_liters'     => $cowLiters,
                'buffalo_liters' => $buffaloLiters,
                'daily_liters'   => $cowLiters + $buffaloLiters,
                'notes'          => $request->notes,
                'latitude'       => $request->latitude,
                'longitude'      => $request->longitude,
                'location_url'   => $request->location_url,
            ]);

            ActivityLog::record('create', 'customer', $customer->id);

            $this->syncTodayDelivery($customer->refresh());

            return response()->json($customer->load(['user', 'line']), 201);
        });
    }

    /** PUT /employee/customers/{customer} — edit a customer's own info.
     *  Employees may only edit customers currently assigned to them, and may
     *  only move a customer between the employee's own delivery lines.
     *  Deleting a customer is an admin-only action — not offered here. */
    public function update(Request $request, Customer $customer): JsonResponse
    {
        $employee = $request->user()->employee;

        if ($customer->employee_id !== $employee->id) {
            return response()->json(['message' => 'You can only edit your own customers.'], 403);
        }

        $request->validate([
            'name'           => 'sometimes|string|max:255',
            'email'          => 'sometimes|nullable|string|max:255|unique:users,email,' . $customer->user_id,
            'phone'          => 'sometimes|digits:10|unique:users,phone,' . $customer->user_id,
            'password'       => 'nullable|string|min:4',
            'address'        => 'sometimes|string',
            'line_id'        => 'nullable|exists:delivery_lines,id',
            'sequence_no'    => 'nullable|integer|min:1',
            'cow_liters'     => 'sometimes|numeric|min:0',
            'buffalo_liters' => 'sometimes|numeric|min:0',
            'notes'          => 'nullable|string',
            'latitude'       => 'nullable|numeric|between:-90,90',
            'longitude'      => 'nullable|numeric|between:-180,180',
            'location_url'   => 'nullable|url|max:500',
        ], [
            'email.unique' => 'This email address is already used by another account.',
            'phone.unique' => 'This phone number is already used by another account.',
            'phone.digits' => 'Phone number must be exactly 10 digits.',
        ]);

        if ($request->has('line_id') && $request->line_id
            && !$employee->deliveryLines()->where('id', $request->line_id)->exists()) {
            return response()->json(['message' => 'You can only assign customers to your own delivery line.'], 403);
        }

        $newCow     = $request->has('cow_liters')     ? (float) $request->cow_liters     : (float) $customer->cow_liters;
        $newBuffalo = $request->has('buffalo_liters') ? (float) $request->buffalo_liters : (float) $customer->buffalo_liters;

        if (($newCow + $newBuffalo) <= 0) {
            return response()->json(['message' => 'Customer must subscribe to at least some cow or buffalo milk.'], 422);
        }

        return DB::transaction(function () use ($request, $customer, $newCow, $newBuffalo) {
            $userFields = $request->only('name', 'email', 'phone');
            if ($request->filled('password')) {
                $userFields['password'] = Hash::make($request->password);
            }
            if (!empty($userFields)) {
                $customer->user->update($userFields);
            }

            // ── Line / sequence logic (mirrors Admin\CustomerController::update) ──
            $oldLineId = $customer->line_id;
            $oldSeqNo  = $customer->sequence_no;
            $newLineId = $request->has('line_id') ? $request->line_id : $oldLineId;

            if ($newLineId != $oldLineId || ($request->has('sequence_no') && $request->sequence_no != $oldSeqNo)) {
                if ($oldLineId && $oldSeqNo) {
                    $this->shiftSequenceDown($oldLineId, $oldSeqNo);
                }
                if ($newLineId) {
                    $seqNo = $this->resolveInsertPosition($newLineId, $request->sequence_no);
                    $this->shiftSequenceUp($newLineId, $seqNo);
                    $customer->update(['line_id' => $newLineId, 'sequence_no' => $seqNo]);
                } else {
                    $customer->update(['line_id' => null, 'sequence_no' => null]);
                }
            }

            $customer->update(array_merge(
                $request->only('address', 'notes', 'latitude', 'longitude', 'location_url'),
                [
                    'cow_liters'     => $newCow,
                    'buffalo_liters' => $newBuffalo,
                    'daily_liters'   => $newCow + $newBuffalo,
                ]
            ));

            $fresh = $customer->fresh();
            $this->syncTodayDelivery($fresh);

            ActivityLog::record('update', 'customer', $customer->id);

            return response()->json($fresh->load(['user', 'line']));
        });
    }

    /* ── Sequence helpers (mirrors Admin\CustomerController) ─────── */

    private function resolveInsertPosition(int $lineId, ?int $requested): int
    {
        if ($requested !== null) {
            return max(1, $requested);
        }
        return (Customer::where('line_id', $lineId)->max('sequence_no') ?? 0) + 1;
    }

    private function shiftSequenceUp(int $lineId, int $fromPosition): void
    {
        Customer::where('line_id', $lineId)
            ->where('sequence_no', '>=', $fromPosition)
            ->increment('sequence_no');
    }

    private function shiftSequenceDown(int $lineId, int $removedPosition): void
    {
        Customer::where('line_id', $lineId)
            ->where('sequence_no', '>', $removedPosition)
            ->decrement('sequence_no');
    }

    private function syncTodayDelivery(Customer $customer): void
    {
        $hasAllocationToday = EmployeeAllocation::where('employee_id', $customer->employee_id)
            ->whereDate('allocation_date', today())
            ->exists();

        if (!$hasAllocationToday) return;

        $existing = Delivery::where('customer_id', $customer->id)
            ->whereDate('delivery_date', today())
            ->first();

        if (!$existing) {
            Delivery::create([
                'customer_id'      => $customer->id,
                'employee_id'      => $customer->employee_id,
                'delivery_date'    => today(),
                'allocated_liters' => $customer->daily_liters,
                'cow_liters'       => $customer->cow_liters,
                'buffalo_liters'   => $customer->buffalo_liters,
                'status'           => 'pending',
            ]);
        } elseif ($existing->status === 'pending') {
            $existing->update([
                'allocated_liters' => $customer->daily_liters,
                'cow_liters'       => $customer->cow_liters,
                'buffalo_liters'   => $customer->buffalo_liters,
            ]);
        }
    }
}
