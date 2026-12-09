<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Employee;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class EmployeeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $employees = Employee::with('user')
            ->when($request->search, fn($q) => $q->whereHas('user', fn($u) =>
                $u->where('name', 'like', "%{$request->search}%")
                    ->orWhere('email', 'like', "%{$request->search}%")
            ))
            ->when($request->status, fn($q) => $q->whereHas('user', fn($u) =>
                $u->where('status', $request->status)
            ))
            ->paginate($request->per_page ?? 15);

        return response()->json($employees);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'name'                    => 'required|string|max:255',
            'email'                   => 'nullable|string|max:255|unique:users,email',
            'phone'                   => 'required|digits:10|unique:users,phone',
            'password'                => 'required|string|min:4',
            'address'                 => 'nullable|string',
            'joining_date'            => 'nullable|date',
            'default_cow_liters'      => 'nullable|numeric|min:0',
            'default_buffalo_liters'  => 'nullable|numeric|min:0',
        ], [
            'email.unique' => 'This email address is already registered.',
            'phone.unique' => 'This phone number is already registered.',
            'phone.digits' => 'Phone number must be exactly 10 digits.',
        ]);

        return DB::transaction(function () use ($request) {
            $user = User::create([
                'name' => $request->name,
                'email' => $request->email,
                'phone' => $request->phone,
                'password' => Hash::make($request->password),
                'role' => 'employee',
            ]);

            $employee = Employee::create([
                'user_id' => $user->id,
                'employee_code' => 'EMP' . str_pad($user->id, 4, '0', STR_PAD_LEFT),
                'address' => $request->address,
                'joining_date' => $request->joining_date,
                'default_cow_liters' => $request->default_cow_liters ?? 0,
                'default_buffalo_liters' => $request->default_buffalo_liters ?? 0,
            ]);

            ActivityLog::record('create', 'employee', $employee->id);

            return response()->json($employee->load('user'), 201);
        });
    }

    public function show(Employee $employee): JsonResponse
    {
        $employee->load([
            'user',
            'deliveryLines.customers' => fn($q) => $q->with('user')->orderBy('sequence_no'),
        ]);

        $stats = [
            'total_customers'       => $employee->customers()->count(),
            'total_lines'           => $employee->deliveryLines()->count(),
            'today_allocated'       => $employee->allocations()->whereDate('allocation_date', today())->sum('allocated_liters'),
            'today_delivered'       => $employee->getTodayDeliveredLitersAttribute(),
            'this_month_deliveries' => $employee->deliveries()
                ->where('delivery_date', 'like', now()->format('Y-m') . '%')
                ->where('status', 'completed')->count(),
        ];

        return response()->json(array_merge($employee->toArray(), ['stats' => $stats]));
    }

    public function update(Request $request, Employee $employee): JsonResponse
    {
        $request->validate([
            'name'                    => 'sometimes|string|max:255',
            'email'                   => 'sometimes|nullable|string|max:255|unique:users,email,' . $employee->user_id,
            'phone'                   => 'sometimes|digits:10|unique:users,phone,' . $employee->user_id,
            'password'                => 'nullable|string|min:4',
            'address'                 => 'nullable|string',
            'joining_date'            => 'nullable|date',
            'status'                  => 'sometimes|in:active,inactive',
            'default_cow_liters'      => 'sometimes|numeric|min:0',
            'default_buffalo_liters'  => 'sometimes|numeric|min:0',
        ], [
            'email.unique'    => 'This email address is already used by another account.',
            'phone.unique'    => 'This phone number is already used by another account.',
            'phone.digits'    => 'Phone number must be exactly 10 digits.',
            'password.min'    => 'Password must be at least 4 characters.',
        ]);

        $userFields = $request->only('name', 'email', 'phone', 'status');

        // Only update password if a new one was provided
        if ($request->filled('password')) {
            $userFields['password'] = Hash::make($request->password);
        }

        $employee->user->update($userFields);
        $employee->update($request->only('address', 'joining_date', 'default_cow_liters', 'default_buffalo_liters'));

        ActivityLog::record('update', 'employee', $employee->id);

        return response()->json($employee->fresh(['user']));
    }

    public function destroy(Employee $employee): JsonResponse
    {
        return response()->json([
            'message' => 'Employees cannot be deleted. All delivery and billing history must be preserved. Use Deactivate to revoke access instead.',
        ], 403);
    }

    public function toggleStatus(Employee $employee): JsonResponse
    {
        $user = $employee->user;
        $user->status = $user->status === 'active' ? 'inactive' : 'active';
        $user->save();

        ActivityLog::record('update', 'employee', $employee->id, ['status' => $user->status]);

        return response()->json(['status' => $user->status]);
    }
}
