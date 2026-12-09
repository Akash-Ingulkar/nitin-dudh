<?php

namespace App\Services;

use App\Models\ShopOrder;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

/**
 * Delivering an online (home page shop) order and recording how it was paid:
 *  - cash          → amount collected by the delivery person
 *  - online        → UPI / online payment taken on the spot (UTR + screenshot optional)
 *  - monthly_bill  → only for existing line customers: every item is added to the customer's
 *                    monthly bill as a product sale (the bill is recalculated if it already exists)
 */
class ShopOrderDeliveryService
{
    public function __construct(private ProductSaleService $sales) {}

    public function deliver(ShopOrder $order, array $data, ?UploadedFile $screenshot, User $by, ?int $employeeId): ShopOrder
    {
        if ($order->status === 'delivered') {
            throw ValidationException::withMessages(['payment_mode' => 'This order is already delivered.']);
        }
        if ($order->status === 'cancelled') {
            throw ValidationException::withMessages(['payment_mode' => 'This order was cancelled.']);
        }

        $mode = $data['payment_mode'];
        $customer = $order->customer;
        if ($mode === 'monthly_bill' && ! $customer) {
            throw ValidationException::withMessages(['payment_mode' => 'Only an existing line customer can add this order to the monthly bill. Take cash or online payment instead.']);
        }

        return DB::transaction(function () use ($order, $data, $screenshot, $by, $employeeId, $mode, $customer) {
            $today = today()->toDateString();
            $path = $screenshot ? $screenshot->store('shop_order_payments', 'public') : null;

            if ($mode === 'monthly_bill') {
                foreach ($order->items as $item) {
                    $this->sales->recordItem($customer, [
                        'product_id'   => $item->product_id,
                        'product_name' => $item->product_name,
                        'unit'         => $item->unit,
                        'unit_price'   => (float) $item->price,
                    ], (float) $item->quantity, $today, $employeeId ?? $order->employee_id, $by->id,
                        "Online order #{$order->order_no}", $order->id);
                }
            }

            $order->update([
                'status'             => 'delivered',
                'payment_mode'       => $mode,
                'paid_amount'        => $mode === 'monthly_bill' ? null : round((float) ($data['paid_amount'] ?? $order->total), 2),
                'payment_ref'        => $mode === 'online' ? ($data['payment_ref'] ?? null) : null,
                'payment_screenshot' => $path,
                'delivered_at'       => now(),
                'delivered_by'       => $by->id,
                'employee_id'        => $order->employee_id ?? $employeeId,
            ]);

            return $order->fresh(['items', 'employee.user', 'customer.user']);
        });
    }

    /** Undo a delivery (admin moved the order back / cancelled it): remove bill entries + payment details */
    public function undoDelivery(ShopOrder $order): void
    {
        if ($order->status !== 'delivered') return;

        DB::transaction(function () use ($order) {
            foreach ($order->productSales as $sale) {
                $this->sales->remove($sale);
            }
            if ($order->payment_screenshot) {
                Storage::disk('public')->delete($order->payment_screenshot);
            }
            $order->update([
                'payment_mode' => null, 'paid_amount' => null, 'payment_ref' => null,
                'payment_screenshot' => null, 'delivered_at' => null, 'delivered_by' => null,
            ]);
        });
    }

    /** Validation rules for the deliver form (multipart) */
    public static function rules(ShopOrder $order): array
    {
        return [
            'payment_mode' => 'required|in:cash,online,monthly_bill',
            'paid_amount'  => 'nullable|required_unless:payment_mode,monthly_bill|numeric|min:0|max:' . max(1, (float) $order->total * 2),
            'payment_ref'  => 'nullable|string|max:100',
            'screenshot'   => 'nullable|image|max:5120',
        ];
    }
}
