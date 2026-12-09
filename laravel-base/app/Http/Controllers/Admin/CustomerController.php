<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Customer;
use App\Models\Delivery;
use App\Models\DeliveryLine;
use App\Models\EmployeeAllocation;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class CustomerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $customers = Customer::with(['user', 'employee.user', 'line'])
            ->when($request->search, fn($q) => $q->whereHas('user', fn($u) =>
                $u->where('name', 'like', "%{$request->search}%")
                    ->orWhere('phone', 'like', "%{$request->search}%")
            ))
            ->when($request->line_id,     fn($q) => $q->where('line_id', $request->line_id))
            ->when($request->employee_id, fn($q) => $q->where('employee_id', $request->employee_id))
            ->when($request->status,      fn($q) => $q->where('account_status', $request->status))
            ->orderBy('line_id')
            ->orderBy('sequence_no')
            ->paginate($request->per_page ?? 15);

        return response()->json($customers);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'name'           => 'required|string|max:255',
            'email'          => 'nullable|string|max:255|unique:users,email',
            'phone'          => 'required|digits:10|unique:users,phone',
            'password'       => 'required|string|min:4',
            'address'        => 'required|string',
            'line_id'        => 'nullable|exists:delivery_lines,id',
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

        if (($request->cow_liters + $request->buffalo_liters) <= 0) {
            return response()->json(['message' => 'Customer must subscribe to at least some cow or buffalo milk.'], 422);
        }

        return DB::transaction(function () use ($request) {
            $user = User::create([
                'name'     => $request->name,
                'email'    => $request->email,
                'phone'    => $request->phone,
                'password' => Hash::make($request->password),
                'role'     => 'customer',
            ]);

            $lineId     = $request->line_id;
            $employeeId = null;
            $seqNo      = null;

            if ($lineId) {
                $line       = DeliveryLine::find($lineId);
                $employeeId = $line?->employee_id;
                $seqNo      = $this->resolveInsertPosition($lineId, $request->sequence_no);
                $this->shiftSequenceUp($lineId, $seqNo);
            }

            $cowLiters     = (float) $request->cow_liters;
            $buffaloLiters = (float) $request->buffalo_liters;
            $totalLiters   = $cowLiters + $buffaloLiters;

            $customer = Customer::create([
                'user_id'        => $user->id,
                'address'        => $request->address,
                'line_id'        => $lineId,
                'sequence_no'    => $seqNo,
                'employee_id'    => $employeeId,
                'cow_liters'     => $cowLiters,
                'buffalo_liters' => $buffaloLiters,
                'daily_liters'   => $totalLiters,
                'notes'          => $request->notes,
                'latitude'       => $request->latitude,
                'longitude'      => $request->longitude,
                'location_url'   => $request->location_url,
            ]);

            ActivityLog::record('create', 'customer', $customer->id);

            $customer->refresh();
            if ($customer->employee_id) {
                $this->syncTodayDelivery($customer);
            }

            return response()->json($customer->load(['user', 'employee.user', 'line.employee.user']), 201);
        });
    }

    /** GET /admin/customers/sample-csv — downloadable CSV template for bulk import */
    public function sampleCsv()
    {
        $rows = [
            ['Name', 'Phone', 'Email', 'Password', 'Address', 'Line Name', 'Cow Liters', 'Buffalo Liters', 'Notes'],
            ['Ramesh Kumar', '9876543210', '', '', '12 MG Road, Pune', 'Line A', '1', '0', 'Leave milk at gate'],
            ['Suresh Patil', '9876543211', 'suresh@example.com', '', 'Flat 4B, Shivaji Nagar', '', '0', '1.5', ''],
        ];

        $callback = function () use ($rows) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF"); // UTF-8 BOM so Excel opens it correctly
            foreach ($rows as $row) {
                fputcsv($out, $row);
            }
            fclose($out);
        };

        return response()->stream($callback, 200, [
            'Content-Type'        => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="nitin-dugdhalay-customers-sample.csv"',
            'Cache-Control'       => 'no-store, no-cache',
            'Pragma'              => 'no-cache',
        ]);
    }

    /** POST /admin/customers/import — bulk-create customers from a CSV file.
     *  Each row is validated and created independently so one bad row doesn't
     *  block the rest; email/phone in the CSV are left un-format-checked,
     *  matching the relaxed validation used on the single Add Customer form.
     *  Password defaults to the customer's phone number when left blank. */
    public function import(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'required|file|mimes:csv,txt|max:2048',
        ]);

        $handle = fopen($request->file('file')->getRealPath(), 'r');
        if ($handle === false) {
            return response()->json(['message' => 'Could not read the uploaded file.'], 422);
        }

        $header = fgetcsv($handle);
        if ($header === false) {
            fclose($handle);
            return response()->json(['message' => 'The CSV file is empty.'], 422);
        }
        $header[0] = preg_replace('/^\xEF\xBB\xBF/', '', $header[0]);
        $header    = array_map(fn($h) => strtolower(trim((string) $h)), $header);

        $col = fn(string $name) => array_search($name, $header, true);
        $idx = [
            'name'     => $col('name'),
            'phone'    => $col('phone'),
            'email'    => $col('email'),
            'password' => $col('password'),
            'address'  => $col('address'),
            'line'     => $col('line name'),
            'cow'      => $col('cow liters'),
            'buffalo'  => $col('buffalo liters'),
            'notes'    => $col('notes'),
        ];

        if ($idx['name'] === false || $idx['phone'] === false || $idx['address'] === false) {
            fclose($handle);
            return response()->json([
                'message' => 'CSV must include at least Name, Phone and Address columns. Download the sample CSV for the expected format.',
            ], 422);
        }

        $get = fn(array $row, $i) => ($i !== false && isset($row[$i])) ? trim((string) $row[$i]) : '';

        // Cache delivery lines by lowercase name so we don't query per row
        $linesByName = DeliveryLine::all()->keyBy(fn($l) => strtolower($l->name));

        $created = 0;
        $errors  = [];
        $rowNum  = 1; // header is row 1

        while (($row = fgetcsv($handle)) !== false) {
            $rowNum++;
            if (count(array_filter($row, fn($v) => trim((string) $v) !== '')) === 0) {
                continue; // skip fully blank rows
            }

            $phone    = preg_replace('/\D/', '', $get($row, $idx['phone']));
            $email    = $get($row, $idx['email']) ?: null;
            $password = $get($row, $idx['password']) ?: $phone;
            $lineName = $get($row, $idx['line']);
            $cow      = $get($row, $idx['cow']);
            $buffalo  = $get($row, $idx['buffalo']);

            $data = [
                'name'           => $get($row, $idx['name']),
                'phone'          => $phone,
                'email'          => $email,
                'password'       => $password,
                'address'        => $get($row, $idx['address']),
                'cow_liters'     => $cow !== '' ? $cow : 0,
                'buffalo_liters' => $buffalo !== '' ? $buffalo : 0,
            ];

            $validator = Validator::make($data, [
                'name'           => 'required|string|max:255',
                'phone'          => 'required|digits:10|unique:users,phone',
                'email'          => 'nullable|string|max:255|unique:users,email',
                'password'       => 'required|string|min:4',
                'address'        => 'required|string',
                'cow_liters'     => 'numeric|min:0',
                'buffalo_liters' => 'numeric|min:0',
            ], [
                'phone.digits' => 'Phone number must be exactly 10 digits.',
                'phone.unique' => 'This phone number is already registered.',
                'email.unique' => 'This email address is already registered.',
            ]);

            if ($validator->fails()) {
                $errors[] = ['row' => $rowNum, 'message' => implode(' ', $validator->errors()->all())];
                continue;
            }

            if (((float) $data['cow_liters'] + (float) $data['buffalo_liters']) <= 0) {
                $errors[] = ['row' => $rowNum, 'message' => 'Must have at least some cow or buffalo milk quantity.'];
                continue;
            }

            $line = null;
            if ($lineName !== '') {
                $line = $linesByName->get(strtolower($lineName));
                if (!$line) {
                    $errors[] = ['row' => $rowNum, 'message' => "Delivery line \"{$lineName}\" not found."];
                    continue;
                }
            }

            try {
                DB::transaction(function () use ($data, $line, $row, $idx, $get) {
                    $user = User::create([
                        'name'     => $data['name'],
                        'email'    => $data['email'],
                        'phone'    => $data['phone'],
                        'password' => Hash::make($data['password']),
                        'role'     => 'customer',
                    ]);

                    $lineId     = $line?->id;
                    $employeeId = $line?->employee_id;
                    $seqNo      = null;

                    if ($lineId) {
                        $seqNo = $this->resolveInsertPosition($lineId, null);
                        $this->shiftSequenceUp($lineId, $seqNo);
                    }

                    $cowLiters     = (float) $data['cow_liters'];
                    $buffaloLiters = (float) $data['buffalo_liters'];

                    $customer = Customer::create([
                        'user_id'        => $user->id,
                        'address'        => $data['address'],
                        'line_id'        => $lineId,
                        'sequence_no'    => $seqNo,
                        'employee_id'    => $employeeId,
                        'cow_liters'     => $cowLiters,
                        'buffalo_liters' => $buffaloLiters,
                        'daily_liters'   => $cowLiters + $buffaloLiters,
                        'notes'          => $get($row, $idx['notes']) ?: null,
                    ]);

                    ActivityLog::record('create', 'customer', $customer->id);

                    $customer->refresh();
                    if ($customer->employee_id) {
                        $this->syncTodayDelivery($customer);
                    }
                });
                $created++;
            } catch (\Exception $e) {
                $errors[] = ['row' => $rowNum, 'message' => 'Could not create this customer: ' . $e->getMessage()];
            }
        }

        fclose($handle);

        return response()->json([
            'total_rows' => $rowNum - 1,
            'created'    => $created,
            'failed'     => count($errors),
            'errors'     => $errors,
        ]);
    }

    public function show(Customer $customer): JsonResponse
    {
        $customer->load(['user', 'employee.user', 'line', 'bills' => fn($q) => $q->latest()->limit(12)]);

        $stats = [
            'total_deliveries'   => $customer->deliveries()->count(),
            'outstanding_balance' => $customer->outstanding_balance,
            'this_month_liters'  => $customer->deliveries()
                ->where('delivery_date', 'like', now()->format('Y-m') . '%')
                ->where('status', 'completed')
                ->sum('delivered_liters'),
        ];

        return response()->json(array_merge($customer->toArray(), ['stats' => $stats]));
    }

    public function update(Request $request, Customer $customer): JsonResponse
    {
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
            'account_status' => 'sometimes|in:active,inactive',
            'notes'          => 'nullable|string',
            'latitude'       => 'nullable|numeric|between:-90,90',
            'longitude'      => 'nullable|numeric|between:-180,180',
            'location_url'   => 'nullable|url|max:500',
        ], [
            'email.unique' => 'This email address is already used by another account.',
            'phone.unique' => 'This phone number is already used by another account.',
            'phone.digits' => 'Phone number must be exactly 10 digits.',
        ]);

        return DB::transaction(function () use ($request, $customer) {
            // ── User fields ──────────────────────────────────────────
            $userFields = $request->only('name', 'email', 'phone');
            if ($request->filled('password')) {
                $userFields['password'] = Hash::make($request->password);
            }
            $customer->user->update($userFields);

            // ── Line / sequence logic ────────────────────────────────
            $oldLineId = $customer->line_id;
            $oldSeqNo  = $customer->sequence_no;
            $newLineId = $request->has('line_id') ? $request->line_id : $oldLineId;

            $employeeId = $customer->employee_id;

            if ($newLineId != $oldLineId || ($request->has('sequence_no') && $request->sequence_no != $oldSeqNo)) {
                // Remove from old position
                if ($oldLineId && $oldSeqNo) {
                    $this->shiftSequenceDown($oldLineId, $oldSeqNo);
                }

                // Insert into new position
                if ($newLineId) {
                    $seqNo = $this->resolveInsertPosition($newLineId, $request->sequence_no);
                    $this->shiftSequenceUp($newLineId, $seqNo);

                    $line       = DeliveryLine::find($newLineId);
                    $employeeId = $line?->employee_id;

                    $customer->update([
                        'line_id'     => $newLineId,
                        'sequence_no' => $seqNo,
                        'employee_id' => $employeeId,
                    ]);
                } else {
                    $customer->update(['line_id' => null, 'sequence_no' => null]);
                }
            }

            // ── Other customer fields ────────────────────────────────
            $cowLiters     = $request->has('cow_liters')     ? (float) $request->cow_liters     : $customer->cow_liters;
            $buffaloLiters = $request->has('buffalo_liters') ? (float) $request->buffalo_liters : $customer->buffalo_liters;
            $customer->update(array_merge(
                $request->only('address', 'account_status', 'notes', 'latitude', 'longitude', 'location_url'),
                [
                    'cow_liters'     => $cowLiters,
                    'buffalo_liters' => $buffaloLiters,
                    'daily_liters'   => $cowLiters + $buffaloLiters,
                ]
            ));

            $fresh = $customer->fresh();

            // Move today's pending deliveries if employee changed
            if ($employeeId && $employeeId != $customer->getOriginal('employee_id')) {
                Delivery::where('customer_id', $customer->id)
                    ->whereDate('delivery_date', today())
                    ->where('status', 'pending')
                    ->update(['employee_id' => $employeeId]);
            }

            if ($fresh->employee_id) {
                $this->syncTodayDelivery($fresh);
            }

            ActivityLog::record('update', 'customer', $customer->id);

            return response()->json($fresh->fresh(['user', 'employee.user', 'line.employee.user']));
        });
    }

    public function destroy(Customer $customer): JsonResponse
    {
        // Free up the sequence slot in the line
        if ($customer->line_id && $customer->sequence_no) {
            $this->shiftSequenceDown($customer->line_id, $customer->sequence_no);
        }

        $customer->delete();
        $customer->user->delete();

        ActivityLog::record('delete', 'customer', $customer->id);

        return response()->json(['message' => 'Customer deleted successfully.']);
    }

    public function reassignEmployee(Request $request, Customer $customer): JsonResponse
    {
        $request->validate(['employee_id' => 'required|exists:employees,id']);

        $customer->update(['employee_id' => $request->employee_id]);

        Delivery::where('customer_id', $customer->id)
            ->whereDate('delivery_date', today())
            ->where('status', 'pending')
            ->update(['employee_id' => $request->employee_id]);

        $this->syncTodayDelivery($customer->fresh());

        ActivityLog::record('update', 'customer', $customer->id, ['employee_id' => $request->employee_id]);

        return response()->json($customer->fresh(['employee.user']));
    }

    /* ── Sequence helpers ──────────────────────────────────────── */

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

    /* ── Today delivery sync ───────────────────────────────────── */

    private function syncTodayDelivery(Customer $customer): void
    {
        if (!$customer->employee_id || $customer->account_status === 'inactive') {
            return;
        }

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
                'employee_id'      => $customer->employee_id,
                'allocated_liters' => $customer->daily_liters,
                'cow_liters'       => $customer->cow_liters,
                'buffalo_liters'   => $customer->buffalo_liters,
            ]);
        }
    }
}
