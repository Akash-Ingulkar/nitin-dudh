<?php

namespace App\Http\Controllers;

use App\Models\Bill;
use App\Models\Payment;
use App\Models\SystemSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Public invoice page data, reached through the link emailed to the customer (no login). */
class InvoiceController extends Controller
{
    public function show(string $token): JsonResponse
    {
        $bill = Bill::where('public_token', $token)->firstOrFail();
        $bill->load(['customer.user:id,name,phone,email', 'payments' => fn ($q) => $q->where('status', 'success')]);

        $deliveries = $bill->customer->deliveries()
            ->where('delivery_date', 'like', $bill->billing_month . '%')
            ->where('status', 'completed')
            ->get(['id', 'delivery_date', 'delivered_liters', 'delivered_cow_liters', 'delivered_buffalo_liters']);

        return response()->json(array_merge($bill->toArray(), [
            'deliveries'    => $deliveries,
            'product_sales' => $bill->productSales()->get(['id', 'product_name', 'unit', 'quantity', 'unit_price', 'amount', 'sale_date']),
            'business_name' => SystemSetting::get('company_name') ?: config('app.name'),
            'pending_payment' => $bill->payments()->where('status', 'pending')->latest()->first(['id', 'amount', 'payment_method', 'payment_date', 'created_at']),
        ], SystemSetting::paymentInfo()));
    }

    /** POST /invoice/{token}/payment — the customer paid by UPI from the invoice link and uploads
     *  the screenshot right there (no login). It waits in Payments for admin approval; once approved
     *  the bill is marked paid as usual. */
    public function submitPayment(Request $request, string $token): JsonResponse
    {
        $bill = Bill::where('public_token', $token)->firstOrFail();

        if ($bill->outstanding_balance <= 0) {
            return response()->json(['message' => 'This bill is already fully paid.'], 422);
        }
        if ($bill->payments()->where('status', 'pending')->exists()) {
            return response()->json(['message' => 'Your payment is already received and waiting for approval.'], 422);
        }

        $request->validate([
            'amount'         => 'required|numeric|min:1|max:' . max(1, ceil((float) $bill->outstanding_balance * 2)),
            'payment_method' => 'required|in:upi,bank_transfer',
            'utr'            => 'nullable|string|max:40',
            'notes'          => 'nullable|string|max:255',
            'screenshot'     => 'required|image|mimes:jpg,jpeg,png,webp|max:5120',
        ], [
            'screenshot.required' => 'Please attach the payment screenshot.',
        ]);

        $notes = trim(implode(' · ', array_filter([
            'Submitted from invoice link',
            $request->utr ? 'UTR: ' . $request->utr : null,
            $request->notes,
        ])));

        $payment = Payment::create([
            'bill_id'        => $bill->id,
            'customer_id'    => $bill->customer_id,
            'amount'         => $request->amount,
            'payment_method' => $request->payment_method,
            'transaction_id' => $request->utr ?: null,
            'payment_date'   => now(),
            'status'         => 'pending',
            'notes'          => mb_substr($notes, 0, 255),
            'recorded_by'    => $bill->customer?->user_id,
            'payment_photo'  => $request->file('screenshot')->store('payment_screenshots', 'public'),
        ]);


        return response()->json([
            'message' => 'Thank you! Your payment of ₹' . number_format((float) $request->amount, 2) . ' is received and will be confirmed soon.',
            'pending_payment' => $payment->only(['id', 'amount', 'payment_method', 'payment_date', 'created_at']),
        ], 201);
    }
}
