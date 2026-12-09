<?php

namespace App\Console\Commands;

use App\Models\Bill;
use App\Services\BillingService;
use Illuminate\Console\Command;

class SendPaymentReminders extends Command
{
    protected $signature = 'reminders:send';
    protected $description = 'Send payment reminders for bills due soon or overdue';

    public function handle(BillingService $billingService): void
    {
        $reminderDays = (int) (\DB::table('system_settings')->where('key', 'reminder_days_before')->value('value') ?? 2);

        $bills = Bill::whereIn('status', ['sent', 'partially_paid'])
            ->where('outstanding_balance', '>', 0)
            ->where('due_date', '<=', now()->addDays($reminderDays))
            ->get();

        $this->info("Sending reminders for {$bills->count()} bills...");

        foreach ($bills as $bill) {
            $billingService->sendPaymentReminder($bill);
        }

        $this->info('✓ Reminders sent.');
    }
}
