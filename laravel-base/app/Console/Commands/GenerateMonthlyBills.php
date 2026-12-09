<?php

namespace App\Console\Commands;

use App\Services\BillingService;
use Illuminate\Console\Command;

class GenerateMonthlyBills extends Command
{
    protected $signature = 'bills:generate {--month= : YYYY-MM format} {--rate= : Rate per liter}';
    protected $description = 'Auto-generate monthly bills for all active customers';

    public function handle(BillingService $billingService): void
    {
        $month = $this->option('month') ?? now()->subMonth()->format('Y-m');
        $rate = $this->option('rate') ?? \DB::table('system_settings')->where('key', 'milk_rate_per_liter')->value('value') ?? 60;

        $this->info("Generating bills for month: $month at rate ₹$rate/liter...");

        $count = $billingService->generateBillsForMonth($month, (float) $rate);

        $this->info("✓ Generated $count bills.");
    }
}
