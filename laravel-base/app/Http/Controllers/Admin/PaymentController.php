<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Bill;
use App\Models\Payment;
use App\Services\NotificationService;
use App\Services\PaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class PaymentController extends Controller
{
    public function __construct(private PaymentService $paymentService) {}

    public function index(Request $request): JsonResponse
    {
        $payments = Payment::with(['customer.user', 'bill'])
            ->when($request->customer_id, fn($q) => $q->where('customer_id', $request->customer_id))
            ->when($request->status, fn($q) => $q->where('status', $request->status))
            ->when($request->method, fn($q) => $q->where('payment_method', $request->method))
            ->latest()
            ->paginate($request->per_page ?? 15);

        return response()->json($payments);
    }

    public function recordCashPayment(Request $request): JsonResponse
    {
        $request->validate([
            'bill_id' => 'required|exists:bills,id',
            'amount' => 'required|numeric|min:1',
            'notes' => 'nullable|string',
        ]);

        $bill = Bill::findOrFail($request->bill_id);

        $payment = Payment::create([
            'bill_id' => $bill->id,
            'customer_id' => $bill->customer_id,
            'amount' => $request->amount,
            'payment_method' => 'cash',
            'payment_date' => now(),
            'status' => 'success',
            'notes' => $request->notes,
            'recorded_by' => auth()->id(),
        ]);

        ActivityLog::record('create', 'payment', $payment->id);

        try {
            app(NotificationService::class)->notifyPaymentReceived($bill->fresh(), (float) $payment->amount);
        } catch (\Exception $e) {
            Log::warning('Payment notification failed: ' . $e->getMessage());
        }

        return response()->json($payment->load(['customer.user', 'bill']), 201);
    }

    public function generateUpiQr(Bill $bill): JsonResponse
    {
        $qrData = $this->paymentService->generateUpiQrCode($bill);

        return response()->json($qrData);
    }

    public function verifyPayment(Request $request, Payment $payment): JsonResponse
    {
        $request->validate(['transaction_id' => 'required|string']);

        $payment->update([
            'transaction_id' => $request->transaction_id,
            'status' => 'success',
            'payment_date' => now(),
        ]);

        ActivityLog::record('update', 'payment', $payment->id, ['status' => 'success']);

        try {
            app(NotificationService::class)->notifyPaymentReceived($payment->bill, (float) $payment->amount);
        } catch (\Exception $e) {
            Log::warning('Payment notification failed: ' . $e->getMessage());
        }

        return response()->json($payment->fresh());
    }

    public function downloadReceipt(Payment $payment)
    {
        return $this->paymentService->generateReceipt($payment);
    }

    /** PATCH /admin/payments/{payment}/approve — confirm an employee-collected or customer-submitted payment */
    public function approve(Request $request, Payment $payment): JsonResponse
    {
        if ($payment->status !== 'pending') {
            return response()->json(['message' => 'This payment has already been reviewed.'], 422);
        }

        $request->validate(['admin_note' => 'nullable|string|max:255']);

        // Payment::booted() applies this to the bill automatically once status is 'success'.
        $payment->update([
            'status'      => 'success',
            'reviewed_by' => auth()->id(),
            'reviewed_at' => now(),
            'admin_note'  => $request->admin_note,
        ]);

        ActivityLog::record('approve', 'payment', $payment->id);

        try {
            app(NotificationService::class)->notifyPaymentReceived($payment->bill, (float) $payment->amount);
        } catch (\Exception $e) {
            Log::warning('Payment notification failed: ' . $e->getMessage());
        }

        return response()->json($payment->fresh(['customer.user', 'bill']));
    }

    /** PATCH /admin/payments/{payment}/reject — decline an employee-collected or customer-submitted payment */
    public function reject(Request $request, Payment $payment): JsonResponse
    {
        if ($payment->status !== 'pending') {
            return response()->json(['message' => 'This payment has already been reviewed.'], 422);
        }

        $request->validate(['admin_note' => 'nullable|string|max:255']);

        $payment->update([
            'status'      => 'failed',
            'reviewed_by' => auth()->id(),
            'reviewed_at' => now(),
            'admin_note'  => $request->admin_note,
        ]);

        ActivityLog::record('reject', 'payment', $payment->id);

        return response()->json($payment->fresh(['customer.user', 'bill']));
    }
}
