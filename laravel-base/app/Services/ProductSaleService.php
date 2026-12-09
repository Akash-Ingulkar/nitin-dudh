<?php

namespace App\Services;

use App\Models\Bill;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductSale;
use Illuminate\Support\Facades\DB;

class ProductSaleService
{
    public function __construct(private BillingService $billing) {}

    /**
     * Record a product a customer took on a day. Price, name and unit are snapshotted from the
     * product catalogue so later price changes don't alter past bills. If that month's bill
     * already exists it is recalculated straight away.
     */
    public function record(Customer $customer, Product $product, float $quantity, string $date, ?int $employeeId, ?int $userId, ?string $notes = null): ProductSale
    {
        return $this->recordItem($customer, [
            'product_id' => $product->id, 'product_name' => $product->name, 'unit' => $product->unit,
            'unit_price' => (float) $product->price,
        ], $quantity, $date, $employeeId, $userId, $notes);
    }

    /**
     * Same as record(), but with the name/unit/price given — used for online orders, where the
     * customer must be billed the price they ordered at (and the product may since have changed).
     */
    public function recordItem(Customer $customer, array $item, float $quantity, string $date, ?int $employeeId, ?int $userId, ?string $notes = null, ?int $shopOrderId = null): ProductSale
    {
        return DB::transaction(function () use ($customer, $item, $quantity, $date, $employeeId, $userId, $notes, $shopOrderId) {
            $unitPrice = (float) $item['unit_price'];
            $sale = ProductSale::create([
                'customer_id'  => $customer->id,
                'product_id'   => $item['product_id'],
                'product_name' => $item['product_name'],
                'unit'         => $item['unit'],
                'shop_order_id' => $shopOrderId,
                'quantity'     => $quantity,
                'unit_price'   => $unitPrice,
                'amount'       => round($quantity * $unitPrice, 2),
                'sale_date'    => $date,
                'employee_id'  => $employeeId ?? $customer->employee_id,
                'created_by'   => $userId,
                'notes'        => $notes,
            ]);

            $this->syncBill($customer->id, substr($date, 0, 7));

            return $sale->load(['customer.user', 'employee.user', 'creator']);
        });
    }

    public function remove(ProductSale $sale): void
    {
        DB::transaction(function () use ($sale) {
            $month = $sale->sale_date->format('Y-m');
            $customerId = $sale->customer_id;
            $sale->delete();
            $this->syncBill($customerId, $month);
        });
    }

    /** Recalculate the customer's bill for that month, if one has been generated already. */
    private function syncBill(int $customerId, string $month): void
    {
        $bill = Bill::where('customer_id', $customerId)->where('billing_month', $month)->first();
        if (! $bill) return;

        $bill = $this->billing->recalculateBill($bill);
        $this->billing->propagateToNextBill($bill);
    }
}
