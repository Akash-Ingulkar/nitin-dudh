<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Bill;
use App\Services\InvoiceMailService;
use App\Models\Customer;
use App\Services\BillingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BillingController extends Controller
{
    public function __construct(private BillingService $billingService) {}

    public function index(Request $request): JsonResponse
    {
        $bills = Bill::with('customer.user')
            ->when($request->month, fn($q) => $q->where('billing_month', $request->month))
            ->when($request->status, fn($q) => $q->where('status', $request->status))
            ->when($request->customer_id, fn($q) => $q->where('customer_id', $request->customer_id))
            ->orderByRaw('CASE WHEN outstanding_balance > 0 THEN 0 ELSE 1 END')
            ->orderByDesc('outstanding_balance')
            ->orderByDesc('created_at')
            ->paginate($request->per_page ?? 25);

        return response()->json($bills);
    }

    public function generateMonthlyBills(Request $request): JsonResponse
    {
        $request->validate(['month' => 'required|date_format:Y-m']);

        $selected = \Carbon\Carbon::createFromFormat('Y-m', $request->month)->startOfMonth();

        if ($selected->greaterThan(now()->startOfMonth())) {
            return response()->json([
                'message' => 'Cannot generate bills for a future month.',
            ], 422);
        }

        $result = $this->billingService->generateBillsForMonth($request->month);

        $created = $result['created'];
        $updated = $result['updated'];
        $parts   = [];
        if ($created > 0) $parts[] = "$created new";
        if ($updated > 0) $parts[] = "$updated refreshed";
        $summary = $parts ? implode(', ', $parts) : 'No changes';

        return response()->json([
            'message' => "Bills processed: $summary.",
            'created' => $created,
            'updated' => $updated,
            'month'   => $request->month,
        ]);
    }

    public function show(Bill $bill): JsonResponse
    {
        $bill->load(['customer.user', 'payments']);

        $deliveries = $bill->customer->deliveries()
            ->where('delivery_date', 'like', $bill->billing_month . '%')
            ->where('status', 'completed')
            ->get();

        return response()->json(array_merge($bill->toArray(), ['deliveries' => $deliveries, 'product_sales' => $bill->productSales()->get()], \App\Models\SystemSetting::paymentInfo()));
    }

    public function recalculate(Bill $bill): JsonResponse
    {
        $bill->load(['customer.user', 'payments']);
        $updated = $this->billingService->recalculateBill($bill);

        $deliveries = $updated->customer->deliveries()
            ->where('delivery_date', 'like', $updated->billing_month . '%')
            ->where('status', 'completed')
            ->get();

        return response()->json(array_merge($updated->toArray(), ['deliveries' => $deliveries]));
    }

    public function adjust(Request $request, Bill $bill): JsonResponse
    {
        $request->validate([
            'adjustments' => 'required|numeric',
            'notes' => 'nullable|string',
        ]);

        $bill->adjustments += $request->adjustments;
        $bill->notes = $request->notes;
        $bill->recalculateTotals();

        ActivityLog::record('update', 'bill', $bill->id, ['adjustments' => $request->adjustments]);

        return response()->json($bill->fresh());
    }

    public function send(Bill $bill): JsonResponse
    {
        $bill->update(['status' => 'sent']);
        $this->billingService->sendBillNotification($bill);

        ActivityLog::record('update', 'bill', $bill->id, ['status' => 'sent']);

        return response()->json(['message' => 'Bill sent to customer.']);
    }

    public function pendingDues(): JsonResponse
    {
        $dues = Bill::with('customer.user')
            ->whereIn('status', ['sent', 'partially_paid', 'generated'])
            ->where('outstanding_balance', '>', 0)
            ->orderByDesc('outstanding_balance')
            ->get();

        $total = $dues->sum('outstanding_balance');

        return response()->json(['total_outstanding' => $total, 'bills' => $dues]);
    }

    public function sendBulkReminders(Request $request): JsonResponse
    {
        $request->validate(['bill_ids' => 'required|array']);

        $bills = Bill::whereIn('id', $request->bill_ids)
            ->whereIn('status', ['sent', 'partially_paid'])
            ->get();

        $count = 0;
        foreach ($bills as $bill) {
            $this->billingService->sendPaymentReminder($bill);
            $count++;
        }

        return response()->json(['message' => "Reminders sent for $count bills."]);
    }

    /**
     * Email each customer their bill for a month with a link to view the invoice.
     * Skips customers without an email address. Returns how many were sent and how ('smtp' or e.g. 'log').
     */
    public function emailInvoices(Request $request, InvoiceMailService $mailer): JsonResponse
    {
        $request->validate([
            'month'       => 'required|date_format:Y-m',
            'only_unpaid' => 'nullable|boolean',
        ]);

        $bills = Bill::with('customer.user')
            ->where('billing_month', $request->month)
            ->where('status', '!=', 'draft')
            ->when($request->boolean('only_unpaid'), fn ($q) => $q->where('outstanding_balance', '>', 0))
            ->get();

        $sent = 0;
        $noEmail = [];
        $failed = [];
        foreach ($bills as $bill) {
            $user = $bill->customer?->user;
            if (! $user?->email) {
                $noEmail[] = $user?->name ?? ('Customer #' . $bill->customer_id);
                continue;
            }
            try {
                $mailer->send($bill);
                $sent++;
            } catch (\Throwable $e) {
                $failed[] = ['name' => $user->name, 'error' => $e->getMessage()];
            }
        }

        ActivityLog::record('update', 'bill_email', 0, ['month' => $request->month, 'sent' => $sent]);

        return response()->json([
            'mode'     => $mailer->mode(),
            'total'    => $bills->count(),
            'sent'     => $sent,
            'no_email' => $noEmail,
            'failed'   => $failed,
        ]);
    }

    /** Email one customer's invoice link */
    public function emailInvoice(Bill $bill, InvoiceMailService $mailer): JsonResponse
    {
        try {
            $mailer->send($bill);
        } catch (\Throwable $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
        return response()->json(['message' => 'Invoice emailed.', 'mode' => $mailer->mode(), 'link' => $bill->publicUrl()]);
    }

    /** Copyable public invoice link for one bill (e.g. to share on WhatsApp) */
    public function invoiceLink(Bill $bill): JsonResponse
    {
        return response()->json(['link' => $bill->publicUrl(), 'token' => $bill->publicToken()]);
    }
}
