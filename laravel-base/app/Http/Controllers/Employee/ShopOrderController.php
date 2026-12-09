<?php

namespace App\Http\Controllers\Employee;

use App\Http\Controllers\Controller;
use App\Models\ShopOrder;
use App\Models\SystemSetting;
use App\Services\ShopOrderDeliveryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Online (home page shop) orders the admin assigned to this delivery employee. */
class ShopOrderController extends Controller
{
    /** GET /employee/shop-orders?tab=pending|done */
    public function index(Request $request): JsonResponse
    {
        $employee = $request->user()->employee;
        $base = ShopOrder::where('employee_id', $employee->id);

        $q = (clone $base)->with(['items', 'customer:id,user_id,employee_id'])
            ->orderByRaw('delivery_date is null, delivery_date')->orderBy('id');
        if ($request->tab === 'done') {
            $q->where('status', 'delivered')->where('delivered_at', '>=', today()->subDays(7))->reorder('delivered_at', 'desc');
        } else {
            $q->whereIn('status', ['new', 'confirmed']);
        }

        $todayDone = (clone $base)->where('status', 'delivered')->whereDate('delivered_at', today());

        return response()->json(array_merge([
            'orders'  => $q->limit(100)->get(),
            'pending' => (clone $base)->whereIn('status', ['new', 'confirmed'])->count(),
            'today'   => [
                'delivered' => (clone $todayDone)->count(),
                'cash'      => round((float) (clone $todayDone)->where('payment_mode', 'cash')->sum('paid_amount'), 2),
                'online'    => round((float) (clone $todayDone)->where('payment_mode', 'online')->sum('paid_amount'), 2),
                'billed'    => round((float) (clone $todayDone)->where('payment_mode', 'monthly_bill')->sum('total'), 2),
            ],
        ], SystemSetting::paymentInfo()));
    }

    /** POST /employee/shop-orders/{order}/deliver (multipart) */
    public function deliver(Request $request, ShopOrder $order, ShopOrderDeliveryService $delivery): JsonResponse
    {
        $employee = $request->user()->employee;
        if ($order->employee_id !== $employee->id) {
            return response()->json(['message' => 'This order is not assigned to you.'], 403);
        }

        $data = $request->validate(ShopOrderDeliveryService::rules($order));
        $order = $delivery->deliver($order, $data, $request->file('screenshot'), $request->user(), $employee->id);

        return response()->json(['message' => 'Order delivered', 'order' => $order]);
    }
}
