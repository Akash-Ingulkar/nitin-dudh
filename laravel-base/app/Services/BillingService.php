<?php

namespace App\Services;

use App\Models\Bill;
use App\Models\Customer;
use App\Models\Delivery;
use App\Models\MilkRate;
use App\Models\ProductSale;
use Illuminate\Support\Facades\Log;

class BillingService
{
    /**
     * Generate monthly bills for all active customers.
     * - If a bill does not exist yet: create it.
     * - If a bill already exists but is NOT fully paid: recalculate delivery totals
     *   (preserving paid_amount and adjustments). This allows re-running mid-month to
     *   include deliveries that happened after the first generation.
     * - If a bill is already fully paid: skip it.
     *
     * Returns ['created' => N, 'updated' => N].
     */
    public function generateBillsForMonth(string $month): array
    {
        $lastDay     = now()->parse($month)->endOfMonth()->toDateString();
        $cowRate     = MilkRate::rateForDate('cow',     $lastDay);
        $buffaloRate = MilkRate::rateForDate('buffalo', $lastDay);

        $customers = Customer::where('account_status', 'active')->get();
        $created = 0;
        $updated = 0;

        foreach ($customers as $customer) {
            [$cowLiters, $buffaloLiters] = $this->resolveDeliveredLiters($customer, $month);

            $totalLiters     = $cowLiters + $buffaloLiters;
            $cowSubtotal     = round($cowLiters * $cowRate, 2);
            $buffaloSubtotal = round($buffaloLiters * $buffaloRate, 2);
            $subtotal        = $cowSubtotal + $buffaloSubtotal;
            $productsAmount  = ProductSale::monthTotal($customer->id, $month);
            $previousDue     = $this->getPreviousDue($customer->id, $month);

            $existing = Bill::where('customer_id', $customer->id)
                ->where('billing_month', $month)
                ->first();

            if ($existing) {
                // Skip fully-paid bills — don't touch them
                if ($existing->status === 'paid') {
                    continue;
                }

                // Recalculate: refresh delivery totals & previous_due; preserve paid_amount & adjustments
                $totalAmount = $subtotal + $productsAmount + (float) $existing->adjustments;
                $grandTotal  = $totalAmount + $previousDue;
                $outstanding = $grandTotal - (float) $existing->paid_amount;

                $existing->update([
                    'total_liters'        => $totalLiters,
                    'cow_liters'          => $cowLiters,
                    'buffalo_liters'      => $buffaloLiters,
                    'cow_rate'            => $cowRate,
                    'buffalo_rate'        => $buffaloRate,
                    'subtotal'            => $subtotal,
                    'cow_subtotal'        => $cowSubtotal,
                    'buffalo_subtotal'    => $buffaloSubtotal,
                    'products_amount'     => $productsAmount,
                    'total_amount'        => $totalAmount,
                    'previous_due'        => $previousDue,
                    'grand_total'         => $grandTotal,
                    'outstanding_balance' => $outstanding,
                    'status'              => $this->resolveStatus($existing->status, $outstanding, (float) $existing->paid_amount),
                ]);
                $updated++;
            } else {
                $grandTotal = $subtotal + $productsAmount + $previousDue;

                Bill::create([
                    'customer_id'         => $customer->id,
                    'billing_month'       => $month,
                    'total_liters'        => $totalLiters,
                    'cow_liters'          => $cowLiters,
                    'buffalo_liters'      => $buffaloLiters,
                    'rate_per_liter'      => 0,
                    'cow_rate'            => $cowRate,
                    'buffalo_rate'        => $buffaloRate,
                    'subtotal'            => $subtotal,
                    'cow_subtotal'        => $cowSubtotal,
                    'buffalo_subtotal'    => $buffaloSubtotal,
                    'products_amount'     => $productsAmount,
                    'adjustments'         => 0,
                    'total_amount'        => $subtotal + $productsAmount,
                    'previous_due'        => $previousDue,
                    'grand_total'         => $grandTotal,
                    'paid_amount'         => 0,
                    'outstanding_balance' => $grandTotal,
                    'due_date'            => now()->parse($month)->addMonth()->day(10),
                    'status'              => 'generated',
                ]);
                $created++;
            }
        }

        return ['created' => $created, 'updated' => $updated];
    }

    /**
     * Recalculate an existing bill from delivery records.
     * Also refreshes previous_due from the actual previous month's outstanding balance.
     * Paid amount is preserved; outstanding is recomputed (may be negative = advance credit).
     */
    public function recalculateBill(Bill $bill): Bill
    {
        $month   = $bill->billing_month;
        $lastDay = now()->parse($month)->endOfMonth()->toDateString();

        $cowRate     = MilkRate::rateForDate('cow',     $lastDay);
        $buffaloRate = MilkRate::rateForDate('buffalo', $lastDay);

        $customer = $bill->customer;
        [$cowLiters, $buffaloLiters] = $this->resolveDeliveredLiters($customer, $month);

        $totalLiters     = $cowLiters + $buffaloLiters;
        $cowSubtotal     = round($cowLiters * $cowRate, 2);
        $buffaloSubtotal = round($buffaloLiters * $buffaloRate, 2);
        $subtotal        = $cowSubtotal + $buffaloSubtotal;
        $productsAmount  = ProductSale::monthTotal($customer->id, $month);
        $totalAmount     = $subtotal + $productsAmount + (float) $bill->adjustments;

        // Always re-fetch from the previous month's actual outstanding balance
        $previousDue = $this->getPreviousDue($customer->id, $month);

        $grandTotal  = $totalAmount + $previousDue;
        // Allow negative outstanding (= customer paid in advance)
        $outstanding = $grandTotal - (float) $bill->paid_amount;

        $status = $this->resolveStatus($bill->status, $outstanding, (float) $bill->paid_amount);

        $bill->update([
            'total_liters'        => $totalLiters,
            'cow_liters'          => $cowLiters,
            'buffalo_liters'      => $buffaloLiters,
            'cow_rate'            => $cowRate,
            'buffalo_rate'        => $buffaloRate,
            'subtotal'            => $subtotal,
            'cow_subtotal'        => $cowSubtotal,
            'buffalo_subtotal'    => $buffaloSubtotal,
            'products_amount'     => $productsAmount,
            'total_amount'        => $totalAmount,
            'previous_due'        => $previousDue,
            'grand_total'         => $grandTotal,
            'outstanding_balance' => $outstanding,
            'status'              => $status,
        ]);

        return $bill->fresh(['customer.user', 'payments']);
    }

    /**
     * When a bill's outstanding_balance changes (payment recorded), push the updated
     * balance into the immediately following month's bill as its previous_due.
     * This keeps the rolling balance accurate without a full recalculate.
     */
    public function propagateToNextBill(Bill $bill): void
    {
        $nextMonth = now()->parse($bill->billing_month)->addMonth()->format('Y-m');

        $nextBill = Bill::where('customer_id', $bill->customer_id)
            ->where('billing_month', $nextMonth)
            ->first();

        if (! $nextBill) return;

        $newPreviousDue = (float) $bill->outstanding_balance;
        $grandTotal     = (float) $nextBill->total_amount + $newPreviousDue;
        $outstanding    = $grandTotal - (float) $nextBill->paid_amount;

        $nextBill->update([
            'previous_due'        => $newPreviousDue,
            'grand_total'         => $grandTotal,
            'outstanding_balance' => $outstanding,
            'status'              => $this->resolveStatus($nextBill->status, $outstanding, (float) $nextBill->paid_amount),
        ]);
    }

    /**
     * Resolve cow and buffalo liters delivered to a customer in a month.
     *
     * Handles MIXED records: some deliveries have per-type columns filled (new),
     * others only have delivered_liters (legacy, before cow/buffalo migration).
     * Each delivery is processed individually:
     *   - If delivered_cow_liters OR delivered_buffalo_liters > 0 → use them directly.
     *   - If both are 0 but delivered_liters > 0 → split by the customer's subscription ratio.
     */
    private function resolveDeliveredLiters(Customer $customer, string $month): array
    {
        $deliveries = Delivery::where('customer_id', $customer->id)
            ->where('delivery_date', 'like', "$month%")
            ->where('status', 'completed')
            ->get(['delivered_cow_liters', 'delivered_buffalo_liters', 'delivered_liters']);

        $subCow   = (float) ($customer->cow_liters ?? 0);
        $subBuf   = (float) ($customer->buffalo_liters ?? 0);
        $subTotal = $subCow + $subBuf;

        $cowLiters    = 0.0;
        $buffaloLiters = 0.0;

        foreach ($deliveries as $d) {
            $dCow   = (float) $d->delivered_cow_liters;
            $dBuf   = (float) $d->delivered_buffalo_liters;
            $dTotal = (float) $d->delivered_liters;

            if ($dCow > 0 || $dBuf > 0) {
                // New record — per-type data present
                $cowLiters    += $dCow;
                $buffaloLiters += $dBuf;
            } elseif ($dTotal > 0) {
                // Legacy record — split by subscription ratio
                if ($subTotal > 0) {
                    $cowLiters    += $dTotal * ($subCow / $subTotal);
                    $buffaloLiters += $dTotal * ($subBuf / $subTotal);
                } else {
                    $cowLiters += $dTotal;
                }
            }
        }

        return [round($cowLiters, 2), round($buffaloLiters, 2)];
    }

    /**
     * Compute the correct status after any recalculation.
     * Handles the case where a previously-'paid' bill gets more liters added
     * and now has outstanding > 0 again.
     */
    private function resolveStatus(string $current, float $outstanding, float $paidAmount): string
    {
        if ($outstanding <= 0 && $paidAmount > 0) {
            return 'paid';
        }
        if ($paidAmount > 0) {
            // Bill had some payment but grand_total increased — reopen as partial
            return 'partially_paid';
        }
        // No payment yet — keep current status, but never keep 'paid' with outstanding > 0
        if ($current === 'paid' || $current === 'draft') {
            return 'generated';
        }
        return $current;
    }

    private function getPreviousDue(int $customerId, string $currentMonth): float
    {
        $prevMonth = now()->parse($currentMonth)->subMonth()->format('Y-m');
        return (float) (Bill::where('customer_id', $customerId)
            ->where('billing_month', $prevMonth)
            ->value('outstanding_balance') ?? 0);
    }

    public function sendBillNotification(Bill $bill): void
    {
        try {
            app(NotificationService::class)->sendBillGenerated($bill);
        } catch (\Exception $e) {
            Log::error('Bill notification failed: ' . $e->getMessage());
        }
    }

    public function sendPaymentReminder(Bill $bill): void
    {
        try {
            app(NotificationService::class)->sendPaymentReminder($bill);
        } catch (\Exception $e) {
            Log::error('Payment reminder failed: ' . $e->getMessage());
        }
    }
}
