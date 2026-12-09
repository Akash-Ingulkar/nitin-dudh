<?php

namespace App\Http\Controllers\Employee;

use App\Http\Controllers\Controller;
use App\Models\Bill;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BillCollectionController extends Controller
{
    /** GET /employee/bills — outstanding bills for this employee's customers */
    public function index(Request $request): JsonResponse
    {
        $employee    = $request->user()->employee;
        $customerIds = $employee->customers()->pluck('id');

        $bills = Bill::with(['customer.user', 'payments'])
            ->whereIn('customer_id', $customerIds)
            ->where(function ($q) {
                // include paid bills (for history) OR pending bills with actual amount due
                $q->where('status', 'paid')
                  ->orWhere(function ($q2) {
                      $q2->whereIn('status', ['generated', 'sent', 'partially_paid'])
                         ->where('outstanding_balance', '>', 0);
                  });
            })
            ->orderBy('billing_month', 'desc')
            ->get();

        return response()->json($bills);
    }

    /** GET /employee/bills/{bill} — full bill detail (for the "View Invoice" button) */
    public function show(Request $request, Bill $bill): JsonResponse
    {
        $employee    = $request->user()->employee;
        $customerIds = $employee->customers()->pluck('id');

        if (! $customerIds->contains($bill->customer_id)) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $bill->load(['customer.user', 'payments']);

        $deliveries = $bill->customer->deliveries()
            ->where('delivery_date', 'like', $bill->billing_month . '%')
            ->where('status', 'completed')
            ->get();

        return response()->json(array_merge($bill->toArray(), ['deliveries' => $deliveries, 'product_sales' => $bill->productSales()->get()], \App\Models\SystemSetting::paymentInfo()));
    }

    /** POST /employee/bills/{bill}/collect — record a cash collection, pending admin approval */
    public function collect(Request $request, Bill $bill): JsonResponse
    {
        $employee    = $request->user()->employee;
        $customerIds = $employee->customers()->pluck('id');

        if (! $customerIds->contains($bill->customer_id)) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        if ($bill->outstanding_balance <= 0) {
            return response()->json(['message' => 'This bill is already fully paid.'], 422);
        }

        if ($bill->payments()->where('status', 'pending')->exists()) {
            return response()->json(['message' => 'A payment for this bill is already awaiting admin approval.'], 422);
        }

        $request->validate([
            'amount' => 'required|numeric|min:0.01',
            'notes'  => 'nullable|string|max:255',
        ]);

        $amount = (float) $request->amount;

        // Employees collect cash in person; an admin reviews and approves it
        // before it's applied to the bill (mirrors the customer payment-proof flow).
        $payment = Payment::create([
            'bill_id'                   => $bill->id,
            'customer_id'               => $bill->customer_id,
            'amount'                    => $amount,
            'payment_method'            => 'cash',
            'payment_date'              => now(),
            'status'                    => 'pending',
            'notes'                     => $request->notes,
            'recorded_by'               => $request->user()->id,
            'collected_by_employee_id'  => $employee->id,
        ]);

        return response()->json([
            'message' => 'Payment of ₹' . number_format($amount, 2) . ' submitted — waiting for admin approval.',
            'payment' => $payment->fresh(),
            'bill'    => $bill->fresh(['customer.user', 'payments']),
        ]);
    }
}
