<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Bill;
use App\Models\Delivery;
use App\Services\BillingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DeliveryController extends Controller
{
    public function __construct(private BillingService $billingService) {}

    /** PUT /admin/deliveries/{delivery} — correct any delivery record, past or
     *  present. Unlike the employee-side edit, there's no "today only"
     *  restriction and no allocation-stock check — the admin is the authority
     *  overriding history. If a bill already exists for that customer+month
     *  and isn't paid, it's recalculated automatically so totals stay in sync. */
    public function update(Request $request, Delivery $delivery): JsonResponse
    {
        $request->validate([
            'delivered_cow_liters'     => 'sometimes|numeric|min:0',
            'delivered_buffalo_liters' => 'sometimes|numeric|min:0',
            'status'                   => 'sometimes|in:pending,completed,failed,skipped',
            'notes'                    => 'sometimes|nullable|string',
        ]);

        $fields = $request->only('notes', 'status');

        $cowGiven     = $request->has('delivered_cow_liters');
        $buffaloGiven = $request->has('delivered_buffalo_liters');

        if ($cowGiven || $buffaloGiven) {
            $newCow     = $cowGiven     ? (float) $request->delivered_cow_liters     : (float) $delivery->delivered_cow_liters;
            $newBuffalo = $buffaloGiven ? (float) $request->delivered_buffalo_liters : (float) $delivery->delivered_buffalo_liters;

            $fields['delivered_cow_liters']     = $newCow;
            $fields['delivered_buffalo_liters'] = $newBuffalo;
            $fields['delivered_liters']         = $newCow + $newBuffalo;
        }

        // Backfill a delivery timestamp if one's being marked completed for the
        // first time (e.g. a missed scan being corrected) — never overwrite an
        // existing one, since this is a historical correction, not a new event.
        if ($request->input('status') === 'completed' && $delivery->status !== 'completed' && !$delivery->delivered_at) {
            $fields['delivered_at'] = now();
        }

        $delivery->update($fields);

        ActivityLog::record('update', 'delivery', $delivery->id);

        // Keep the bill in sync if one already exists for this customer+month.
        $billWarning = null;
        $bill = Bill::where('customer_id', $delivery->customer_id)
            ->where('billing_month', $delivery->delivery_date->format('Y-m'))
            ->first();

        if ($bill) {
            if ($bill->status === 'paid') {
                $billWarning = "Bill #{$bill->id} for this month is already marked paid — recalculate it manually if the total needs to change.";
            } else {
                $this->billingService->recalculateBill($bill);
            }
        }

        return response()->json([
            'delivery'     => $delivery->fresh(['customer.user', 'employee.user']),
            'bill_warning' => $billWarning,
        ]);
    }

    /** POST /admin/deliveries/bulk-update — save many edited rows at once (month-wise page).
     *  Each row: id, delivered_cow_liters, delivered_buffalo_liters, status, notes.
     *  Unpaid bills for the affected customer+months are recalculated once each. */
    public function bulkUpdate(Request $request): JsonResponse
    {
        $request->validate([
            'deliveries'                            => 'required|array|min:1|max:100',
            'deliveries.*.id'                       => 'required|integer|exists:deliveries,id',
            'deliveries.*.delivered_cow_liters'     => 'required|numeric|min:0|max:999',
            'deliveries.*.delivered_buffalo_liters' => 'required|numeric|min:0|max:999',
            'deliveries.*.status'                   => 'required|in:pending,completed,failed,skipped',
            'deliveries.*.notes'                    => 'nullable|string|max:500',
        ]);

        $rows = collect($request->deliveries)->keyBy('id');
        $deliveries = Delivery::whereIn('id', $rows->keys())->get();
        $billKeys = [];

        \Illuminate\Support\Facades\DB::transaction(function () use ($deliveries, $rows, &$billKeys) {
            foreach ($deliveries as $d) {
                $r = $rows[$d->id];
                $cow = (float) $r['delivered_cow_liters'];
                $buf = (float) $r['delivered_buffalo_liters'];
                $fields = [
                    'status'                   => $r['status'],
                    'delivered_cow_liters'     => $cow,
                    'delivered_buffalo_liters' => $buf,
                    'delivered_liters'         => $cow + $buf,
                    'notes'                    => ($r['notes'] ?? null) ?: null,
                ];
                if ($r['status'] === 'completed' && ! $d->delivered_at) $fields['delivered_at'] = now();
                $d->update($fields);
                $billKeys[$d->customer_id . '|' . $d->delivery_date->format('Y-m')] = true;
            }
        });

        $paidBills = 0;
        foreach (array_keys($billKeys) as $key) {
            [$customerId, $month] = explode('|', $key);
            $bill = Bill::where('customer_id', $customerId)->where('billing_month', $month)->first();
            if (! $bill) continue;
            if ($bill->status === 'paid') { $paidBills++; continue; }
            $this->billingService->recalculateBill($bill);
        }

        ActivityLog::record('update', 'delivery_bulk_edit', 0, ['updated' => $deliveries->count()]);

        return response()->json([
            'updated'      => $deliveries->count(),
            'bill_warning' => $paidBills > 0
                ? "{$paidBills} bill(s) for this month are already marked paid — recalculate them manually if the totals need to change."
                : null,
        ]);
    }

    /** POST /admin/deliveries/bulk-complete — mark many pending deliveries as delivered
     *  with each customer's planned cow/buffalo litres. Deliveries with nothing planned
     *  (0 L) are skipped. Affected bills that aren't paid are recalculated once each. */
    public function bulkComplete(Request $request): JsonResponse
    {
        $request->validate([
            'ids'   => 'required|array|min:1|max:1000',
            'ids.*' => 'integer',
        ]);

        $deliveries = Delivery::whereIn('id', $request->ids)->where('status', 'pending')->get();
        $done = 0;
        $skipped = [];
        $billKeys = [];

        \Illuminate\Support\Facades\DB::transaction(function () use ($deliveries, &$done, &$skipped, &$billKeys) {
            foreach ($deliveries as $d) {
                $cow     = (float) $d->cow_liters;
                $buffalo = (float) $d->buffalo_liters;
                // older records only have a single total
                if ($cow + $buffalo <= 0 && (float) $d->allocated_liters > 0) $cow = (float) $d->allocated_liters;

                if ($cow + $buffalo <= 0) {
                    $skipped[] = $d->customer?->user?->name ?? "Delivery #{$d->id}";
                    continue;
                }

                $d->update([
                    'status'                   => 'completed',
                    'delivered_cow_liters'     => $cow,
                    'delivered_buffalo_liters' => $buffalo,
                    'delivered_liters'         => $cow + $buffalo,
                    'delivered_at'             => $d->delivered_at ?? now(),
                ]);
                $done++;
                $billKeys[$d->customer_id . '|' . $d->delivery_date->format('Y-m')] = true;
            }
        });

        // Keep existing (unpaid) bills in sync — once per customer+month
        $paidBills = 0;
        foreach (array_keys($billKeys) as $key) {
            [$customerId, $month] = explode('|', $key);
            $bill = Bill::where('customer_id', $customerId)->where('billing_month', $month)->first();
            if (! $bill) continue;
            if ($bill->status === 'paid') { $paidBills++; continue; }
            $this->billingService->recalculateBill($bill);
        }

        ActivityLog::record('update', 'delivery_bulk', 0, ['completed' => $done, 'skipped' => count($skipped)]);

        return response()->json([
            'completed'    => $done,
            'skipped'      => $skipped,
            'bill_warning' => $paidBills > 0
                ? "{$paidBills} bill(s) for these customers are already marked paid — recalculate them manually if the totals need to change."
                : null,
        ]);
    }
}
