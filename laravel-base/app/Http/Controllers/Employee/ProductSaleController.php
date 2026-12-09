<?php

namespace App\Http\Controllers\Employee;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductSale;
use App\Services\ProductSaleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductSaleController extends Controller
{
    public function __construct(private ProductSaleService $sales) {}

    /** Products the employee gave to their customers on a day (default today) */
    public function index(Request $request): JsonResponse
    {
        $employee = $request->user()->employee;
        $date = $request->date ?? today()->toDateString();

        $sales = ProductSale::with('customer.user')
            ->whereIn('customer_id', $employee->customers()->pluck('id'))
            ->whereDate('sale_date', $date)
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'date'         => $date,
            'sales'        => $sales,
            'total_amount' => round((float) $sales->sum('amount'), 2),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $employee = $request->user()->employee;

        $data = $request->validate([
            'customer_id' => 'required|integer',
            'product_id'  => 'required|exists:products,id',
            'quantity'    => 'required|numeric|min:0.01|max:999',
            'sale_date'   => 'nullable|date|before_or_equal:today|after_or_equal:' . today()->subDays(7)->toDateString(),
            'notes'       => 'nullable|string|max:255',
        ]);

        $customer = $employee->customers()->whereKey($data['customer_id'])->first();
        if (! $customer) {
            return response()->json(['message' => 'This customer is not on your delivery list.'], 403);
        }

        $product = Product::findOrFail($data['product_id']);
        if (! $product->is_available) {
            return response()->json(['message' => 'This product is not available right now.'], 422);
        }

        $sale = $this->sales->record(
            $customer, $product, (float) $data['quantity'],
            $data['sale_date'] ?? today()->toDateString(),
            $employee->id, $request->user()->id, $data['notes'] ?? null,
        );

        ActivityLog::record('create', 'product_sale', $sale->id, ['amount' => $sale->amount]);

        return response()->json(['message' => 'Product added to the customer\'s bill.', 'sale' => $sale], 201);
    }

    /** Employees may undo only entries they made themselves, on the same day */
    public function destroy(Request $request, ProductSale $productSale): JsonResponse
    {
        if ($productSale->created_by !== $request->user()->id || ! $productSale->created_at->isToday()) {
            return response()->json(['message' => 'You can only remove products you added today. Ask the admin to change older entries.'], 403);
        }

        $this->sales->remove($productSale);
        ActivityLog::record('delete', 'product_sale', $productSale->id, ['amount' => $productSale->amount]);

        return response()->json(['message' => 'Product removed.']);
    }
}
