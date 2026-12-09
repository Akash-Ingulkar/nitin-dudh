<?php

namespace App\Console\Commands;

use App\Models\Bill;
use App\Models\SystemSetting;
use App\Services\NotificationService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class SendWhatsAppReminders extends Command
{
    protected $signature = 'whatsapp:reminders
        {--month= : Billing month (Y-m), defaults to current month}
        {--dry-run : List customers without sending}';

    protected $description = 'Send WhatsApp payment reminder to all customers with outstanding balance';

    public function handle(NotificationService $notifier): int
    {
        if (SystemSetting::get('whatsapp_enabled', '0') !== '1') {
            $this->error('WhatsApp is disabled in settings.');
            return 1;
        }

        $month = $this->option('month') ?? now()->format('Y-m');
        $dryRun = $this->option('dry-run');

        $bills = Bill::with('customer.user')
            ->where('billing_month', $month)
            ->where('outstanding_balance', '>', 0)
            ->whereIn('status', ['generated', 'sent', 'partially_paid'])
            ->get();

        if ($bills->isEmpty()) {
            $this->info("No outstanding bills for {$month}.");
            return 0;
        }

        $this->info("Found {$bills->count()} outstanding bills for {$month}" . ($dryRun ? ' [DRY RUN]' : ''));

        $sent = 0; $failed = 0;

        foreach ($bills as $bill) {
            $name  = $bill->customer->user->name ?? '—';
            $phone = $bill->customer->user->phone ?? null;
            $bal   = $bill->outstanding_balance;

            if (!$phone) {
                $this->warn("  SKIP  {$name} — no phone number");
                continue;
            }

            if ($dryRun) {
                $this->line("  WOULD SEND  {$name} ({$phone}) — ₹{$bal} outstanding");
                continue;
            }

            try {
                $notifier->waPaymentReminder($bill);
                $this->info("  ✓ Sent  {$name} ({$phone}) — ₹{$bal}");
                $sent++;
                usleep(300_000); // 300ms delay between messages to avoid rate limits
            } catch (\Exception $e) {
                $this->error("  ✗ Failed  {$name} ({$phone}) — " . $e->getMessage());
                Log::error("WhatsApp reminder failed for bill #{$bill->id}: " . $e->getMessage());
                $failed++;
            }
        }

        if (!$dryRun) {
            $this->newLine();
            $this->info("Done — {$sent} sent, {$failed} failed.");
        }

        return 0;
    }
}
