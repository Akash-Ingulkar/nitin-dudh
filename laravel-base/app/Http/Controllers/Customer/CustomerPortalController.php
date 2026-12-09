<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Models\Bill;
use App\Models\Delivery;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerPortalController extends Controller
{
    public function dashboard(Request $request): JsonResponse
    {
        $customer = $request->user()->customer;

        $currentBill = $customer->bills()
            ->where('billing_month', now()->format('Y-m'))
            ->first();

        $recentDeliveries = $customer->deliveries()
            ->latest('delivery_date')
            ->limit(7)
            ->get();

        return response()->json([
            'customer' => $customer->load('employee.user'),
            'current_bill' => $currentBill,
            'outstanding_balance' => $customer->outstanding_balance,
            'recent_deliveries' => $recentDeliveries,
            'today_delivery' => $customer->deliveries()->today()->first(),
        ]);
    }

    public function deliveries(Request $request): JsonResponse
    {
        $customer = $request->user()->customer;

        $deliveries = $customer->deliveries()
            ->when($request->month, fn($q) => $q->where('delivery_date', 'like', $request->month . '%'))
            ->when($request->status, fn($q) => $q->where('status', $request->status))
            ->latest('delivery_date')
            ->paginate($request->per_page ?? 30);

        return response()->json($deliveries);
    }

    public function bills(Request $request): JsonResponse
    {
        $customer = $request->user()->customer;

        $bills = $customer->bills()
            ->with('payments')
            ->whereIn('status', ['generated', 'sent', 'partially_paid', 'paid'])
            ->when($request->month, fn($q) => $q->where('billing_month', $request->month))
            ->latest()
            ->paginate($request->per_page ?? 12);

        return response()->json($bills);
    }

    public function billDetail(Request $request, Bill $bill): JsonResponse
    {
        $customer = $request->user()->customer;

        if ($bill->customer_id !== $customer->id) {
            abort(403);
        }

        $deliveries = $customer->deliveries()
            ->where('delivery_date', 'like', $bill->billing_month . '%')
            ->where('status', 'completed')
            ->get();

        return response()->json([
            'bill' => $bill->load(['payments', 'customer.user']),
            'deliveries' => $deliveries,
            'product_sales' => $bill->productSales()->get(),
        ]);
    }

    public function payments(Request $request): JsonResponse
    {
        $customer = $request->user()->customer;

        $payments = $customer->payments()
            ->with('bill')
            ->where('status', 'success')
            ->latest()
            ->paginate($request->per_page ?? 12);

        return response()->json($payments);
    }

    /** POST /customer/bills/{bill}/payments — submit a payment with a screenshot for admin approval. */
    public function submitPayment(Request $request, Bill $bill): JsonResponse
    {
        $customer = $request->user()->customer;

        if ($bill->customer_id !== $customer->id) {
            abort(403);
        }

        if ($bill->outstanding_balance <= 0) {
            return response()->json(['message' => 'This bill is already fully paid.'], 422);
        }

        if ($bill->payments()->where('status', 'pending')->exists()) {
            return response()->json(['message' => 'A payment for this bill is already awaiting admin approval.'], 422);
        }

        $request->validate([
            'amount'         => 'required|numeric|min:0.01',
            'payment_method' => 'required|in:upi,bank_transfer,cash',
            'notes'          => 'nullable|string|max:255',
            'screenshot'     => 'required|image|mimes:jpg,jpeg,png,webp|max:5120',
        ]);

        $payment = Payment::create([
            'bill_id'        => $bill->id,
            'customer_id'    => $customer->id,
            'amount'         => $request->amount,
            'payment_method' => $request->payment_method,
            'payment_date'   => now(),
            'status'         => 'pending',
            'notes'          => $request->notes,
            'recorded_by'    => $request->user()->id,
            'payment_photo'  => $request->file('screenshot')->store('payment_screenshots', 'public'),
        ]);

        return response()->json([
            'message' => 'Payment of ₹' . number_format((float) $request->amount, 2) . ' submitted — awaiting admin approval.',
            'payment' => $payment->fresh(),
            'bill'    => $bill->fresh(['payments']),
        ], 201);
    }

    public function notifications(Request $request): JsonResponse
    {
        $notifications = \App\Models\ActivityLog::where('user_id', $request->user()->id)
            ->latest()
            ->limit(20)
            ->get();

        return response()->json($notifications);
    }
}
