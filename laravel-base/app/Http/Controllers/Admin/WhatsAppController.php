<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Bill;
use App\Models\SystemSetting;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class WhatsAppController extends Controller
{
    public function __construct(private NotificationService $notifier) {}

    /** POST /admin/whatsapp/send-bill — send single bill on WhatsApp */
    public function sendBill(Request $request): JsonResponse
    {
        $request->validate(['bill_id' => 'required|exists:bills,id']);

        $bill = Bill::with('customer.user')->findOrFail($request->bill_id);
        $phone = $bill->customer->user->phone ?? null;

        if (!$phone) {
            return response()->json(['message' => 'Customer has no phone number.'], 422);
        }

        try {
            $this->notifier->waBillGenerated($bill);
            return response()->json(['message' => "WhatsApp bill sent to {$bill->customer->user->name} ({$phone})"]);
        } catch (\Exception $e) {
            Log::error("WhatsApp sendBill failed for bill #{$bill->id}: " . $e->getMessage());
            return response()->json(['message' => 'WhatsApp send failed: ' . $e->getMessage()], 422);
        }
    }

    /** POST /admin/whatsapp/send-reminder — send single payment reminder */
    public function sendReminder(Request $request): JsonResponse
    {
        $request->validate(['bill_id' => 'required|exists:bills,id']);

        $bill = Bill::with('customer.user')->findOrFail($request->bill_id);

        if ($bill->outstanding_balance <= 0) {
            return response()->json(['message' => 'This bill is already fully paid.'], 422);
        }

        try {
            $this->notifier->waPaymentReminder($bill);
            return response()->json(['message' => "Reminder sent to {$bill->customer->user->name}"]);
        } catch (\Exception $e) {
            Log::error("WhatsApp reminder failed for bill #{$bill->id}: " . $e->getMessage());
            return response()->json(['message' => 'WhatsApp send failed: ' . $e->getMessage()], 422);
        }
    }

    /** POST /admin/whatsapp/bulk-send-bills — send the initial bill notification,
     *  in bulk, to every customer whose bill for the month is still 'generated'
     *  (i.e. not yet sent). Marks each bill 'sent' as it succeeds, so a bill
     *  already sent (or paid/partially paid) is never re-sent by this action. */
    public function bulkSendBills(Request $request): JsonResponse
    {
        $request->validate(['month' => 'required|date_format:Y-m']);

        if (SystemSetting::get('whatsapp_enabled', '0') !== '1') {
            return response()->json(['message' => 'WhatsApp is disabled in settings.'], 422);
        }

        $bills = Bill::with('customer.user')
            ->where('billing_month', $request->month)
            ->where('status', 'generated')
            ->get();

        if ($bills->isEmpty()) {
            return response()->json(['message' => 'No generated bills waiting to be sent for this month.', 'sent' => 0]);
        }

        $sent = 0; $failed = 0; $skipped = 0;

        foreach ($bills as $bill) {
            $phone = $bill->customer->user->phone ?? null;
            if (!$phone) { $skipped++; continue; }

            try {
                $this->notifier->waBillGenerated($bill);
                $bill->update(['status' => 'sent']);
                $sent++;
                usleep(300_000);
            } catch (\Exception $e) {
                Log::error("Bulk WA bill send failed for bill #{$bill->id}: " . $e->getMessage());
                $failed++;
            }
        }

        return response()->json([
            'message' => "Bulk bill send complete: {$sent} sent, {$failed} failed, {$skipped} skipped (no phone).",
            'sent' => $sent, 'failed' => $failed, 'skipped' => $skipped,
        ]);
    }

    /** POST /admin/whatsapp/bulk-reminders — bulk reminder for a month */
    public function bulkReminders(Request $request): JsonResponse
    {
        $request->validate(['month' => 'required|date_format:Y-m']);

        if (SystemSetting::get('whatsapp_enabled', '0') !== '1') {
            return response()->json(['message' => 'WhatsApp is disabled in settings.'], 422);
        }

        $bills = Bill::with('customer.user')
            ->where('billing_month', $request->month)
            ->where('outstanding_balance', '>', 0)
            ->whereIn('status', ['generated', 'sent', 'partially_paid'])
            ->get();

        if ($bills->isEmpty()) {
            return response()->json(['message' => 'No outstanding bills for this month.', 'sent' => 0]);
        }

        $sent = 0; $failed = 0; $skipped = 0;

        foreach ($bills as $bill) {
            $phone = $bill->customer->user->phone ?? null;
            if (!$phone) { $skipped++; continue; }

            try {
                $this->notifier->waPaymentReminder($bill);
                $sent++;
                usleep(300_000);
            } catch (\Exception $e) {
                Log::error("Bulk WA reminder failed for bill #{$bill->id}: " . $e->getMessage());
                $failed++;
            }
        }

        return response()->json([
            'message' => "Bulk reminders complete: {$sent} sent, {$failed} failed, {$skipped} skipped (no phone).",
            'sent' => $sent, 'failed' => $failed, 'skipped' => $skipped,
        ]);
    }
}
