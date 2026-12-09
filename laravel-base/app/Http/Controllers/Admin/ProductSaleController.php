<?php

namespace App\Http\Controllers\Admin;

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

    /** List product sales for a day (default today) or a month, optionally for one customer */
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'date'        => 'nullable|date',
            'month'       => 'nullable|date_format:Y-m',
            'customer_id' => 'nullable|integer',
        ]);

        $query = ProductSale::with(['customer.user', 'employee.user', 'creator'])
            ->when($request->customer_id, fn ($q) => $q->where('customer_id', $request->customer_id));

        if ($request->month) $query->forMonth($request->month);
        else $query->whereDate('sale_date', $request->date ?? today()->toDateString());

        $sales = $query->orderByDesc('sale_date')->orderByDesc('id')->get();

        return response()->json([
            'sales'        => $sales,
            'total_amount' => round((float) $sales->sum('amount'), 2),
            'total_items'  => $sales->count(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'customer_id' => 'required|exists:customers,id',
            'product_id'  => 'required|exists:products,id',
            'quantity'    => 'required|numeric|min:0.01|max:999',
            'sale_date'   => 'required|date|before_or_equal:today',
            'notes'       => 'nullable|string|max:255',
        ]);

        $sale = $this->sales->record(
            Customer::findOrFail($data['customer_id']),
            Product::findOrFail($data['product_id']),
            (float) $data['quantity'],
            $data['sale_date'],
            null,
            $request->user()->id,
            $data['notes'] ?? null,
        );

        ActivityLog::record('create', 'product_sale', $sale->id, ['amount' => $sale->amount]);

        return response()->json(['message' => 'Product added to the customer\'s bill.', 'sale' => $sale], 201);
    }

    public function destroy(ProductSale $productSale): JsonResponse
    {
        $this->sales->remove($productSale);
        ActivityLog::record('delete', 'product_sale', $productSale->id, ['amount' => $productSale->amount]);

        return response()->json(['message' => 'Product removed from the customer\'s bill.']);
    }
}
