<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\Employee;
use App\Models\Product;
use App\Models\ShopOrder;
use App\Services\ShopOrderDeliveryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Home page shop: visitors place product orders; the admin sees and manages them. */
class ShopOrderController extends Controller
{
    /** POST /shop-orders (public home page shop) — matched to a line customer by phone */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'customer_name'      => 'required|string|min:2|max:100',
            'phone'              => ['required', 'regex:/^[6-9]\d{9}$/'],
            'address'            => 'required|string|min:5|max:400',
            'delivery_date'      => 'nullable|date|after_or_equal:today',
            'notes'              => 'nullable|string|max:500',
            'items'              => 'required|array|min:1|max:30',
            'items.*.product_id' => 'required|integer|distinct',
            'items.*.quantity'   => 'required|integer|min:1|max:50',
        ], [
            'phone.regex' => 'Enter a valid 10-digit mobile number.',
            'items.required' => 'Your cart is empty.',
        ]);

        $customerId = Customer::whereHas('user', fn ($q) => $q->where('phone', $data['phone']))->value('id');

        return $this->createOrder($data, $customerId);
    }

    /**
     * POST /customer/shop-orders — a logged-in customer orders from their panel.
     * Name and phone come from their account, so the order is always linked to them
     * (and can be added to their monthly bill on delivery).
     */
    public function customerStore(Request $request): JsonResponse
    {
        $user = $request->user();
        $customer = $user->customer;
        if (! $customer) return response()->json(['message' => 'Customer account not found.'], 403);

        $data = $request->validate([
            'address'            => 'required|string|min:5|max:400',
            'delivery_date'      => 'nullable|date|after_or_equal:today',
            'notes'              => 'nullable|string|max:500',
            'items'              => 'required|array|min:1|max:30',
            'items.*.product_id' => 'required|integer|distinct',
            'items.*.quantity'   => 'required|integer|min:1|max:50',
        ], ['items.required' => 'Your cart is empty.']);

        $data['customer_name'] = $user->name;
        $data['phone'] = $user->phone;

        return $this->createOrder($data, $customer->id);
    }

    /** GET /customer/shop-profile — name / phone / saved address to prefill the order form */
    public function customerProfile(Request $request): JsonResponse
    {
        $u = $request->user();
        return response()->json(['name' => $u->name, 'phone' => $u->phone, 'address' => $u->customer?->address]);
    }

    /** GET /customer/shop-orders — the customer's own orders, newest first */
    public function customerIndex(Request $request): JsonResponse
    {
        $customer = $request->user()->customer;
        if (! $customer) return response()->json([]);

        return response()->json(
            ShopOrder::with('items')->where('customer_id', $customer->id)->latest('id')->limit(50)->get()
                ->map(fn ($o) => collect($o->only(['id', 'order_no', 'address', 'delivery_date', 'notes', 'total', 'status', 'payment_mode', 'paid_amount', 'delivered_at', 'created_at']))
                    ->put('items', $o->items)->put('assigned', (bool) $o->employee_id))
        );
    }

    /** Create the order; prices always come from the database, never from the browser */
    private function createOrder(array $data, ?int $customerId): JsonResponse
    {
        $qty = collect($data['items'])->pluck('quantity', 'product_id');
        $products = Product::whereIn('id', $qty->keys())->where('is_available', true)->get()->keyBy('id');
        if ($products->count() !== $qty->count()) {
            return response()->json(['message' => 'Some products in your cart are no longer available. Please refresh the page and try again.'], 422);
        }

        $order = DB::transaction(function () use ($data, $qty, $products, $customerId) {
            $order = ShopOrder::create([
                'order_no'      => 'TMP-' . uniqid(),
                'customer_id'   => $customerId,
                'customer_name' => trim($data['customer_name']),
                'phone'         => $data['phone'],
                'address'       => trim($data['address']),
                'delivery_date' => $data['delivery_date'] ?? null,
                'notes'         => isset($data['notes']) ? trim($data['notes']) ?: null : null,
                'total'         => 0,
                'status'        => 'new',
            ]);
            $total = 0;
            foreach ($qty as $productId => $q) {
                $p = $products[$productId];
                $amount = round((float) $p->price * $q, 2);
                $total += $amount;
                $order->items()->create([
                    'product_id' => $p->id, 'product_name' => $p->name, 'unit' => $p->unit,
                    'price' => $p->price, 'quantity' => $q, 'amount' => $amount,
                ]);
            }
            $order->update(['order_no' => 'ND' . str_pad((string) $order->id, 5, '0', STR_PAD_LEFT), 'total' => $total]);
            return $order;
        });

        return response()->json([
            'message' => 'Order placed',
            'order'   => $order->fresh('items'),
            'whatsapp_number' => BrandingController::data()['whatsapp_number'],
        ], 201);
    }

    /** GET /admin/shop-orders?status=new — newest first, with counts per status */
    public function index(Request $request): JsonResponse
    {
        $q = ShopOrder::with(['items', 'employee.user:id,name,phone', 'customer:id,user_id,employee_id', 'customer.user:id,name,phone', 'deliveredBy:id,name'])->latest();
        if ($request->filled('status') && $request->status !== 'all') $q->where('status', $request->status);
        if ($request->filled('employee_id')) $q->where('employee_id', $request->employee_id);
        if ($request->filled('search')) {
            $s = $request->search;
            $q->where(fn ($w) => $w->where('customer_name', 'like', "%{$s}%")->orWhere('phone', 'like', "%{$s}%")->orWhere('order_no', 'like', "%{$s}%"));
        }

        $today = ShopOrder::where('status', 'delivered')->whereDate('delivered_at', today());

        return response()->json([
            'orders' => $q->paginate(20),
            'counts' => ShopOrder::select('status', DB::raw('count(*) as n'))->groupBy('status')->pluck('n', 'status'),
            // today's collection by payment type, for the summary strip
            'today'  => [
                'cash'         => round((float) (clone $today)->where('payment_mode', 'cash')->sum('paid_amount'), 2),
                'online'       => round((float) (clone $today)->where('payment_mode', 'online')->sum('paid_amount'), 2),
                'monthly_bill' => round((float) (clone $today)->where('payment_mode', 'monthly_bill')->sum('total'), 2),
                'unassigned'   => ShopOrder::whereIn('status', ['new', 'confirmed'])->whereNull('employee_id')->count(),
            ],
            'employees' => Employee::with('user:id,name,phone,status')->get()
                ->filter(fn ($e) => $e->user && $e->user->status !== 'inactive')
                ->map(fn ($e) => ['id' => $e->id, 'name' => $e->user->name, 'phone' => $e->user->phone])->values(),
        ]);
    }

    /** GET /admin/shop-orders/new-count — for the sidebar badge */
    public function newCount(): JsonResponse
    {
        // `latest` lets the admin panel ring when a brand-new order arrives
        return response()->json([
            'count'  => ShopOrder::where('status', 'new')->count(),
            'new_ids' => ShopOrder::where('status', 'new')->pluck('id'),   // the ring stops once its orders leave "new"
            'latest' => ShopOrder::latest('id')->first(['id', 'order_no', 'customer_name', 'total', 'status']),
        ]);
    }

    /** PATCH /admin/shop-orders/{order} — change status / add a note */
    public function update(Request $request, ShopOrder $order, ShopOrderDeliveryService $delivery): JsonResponse
    {
        $data = $request->validate([
            // "delivered" goes through deliver(), which records how the order was paid
            'status'     => 'sometimes|in:new,confirmed,cancelled',
            'admin_note' => 'sometimes|nullable|string|max:255',
        ]);
        if (isset($data['status']) && $data['status'] !== 'delivered') {
            $delivery->undoDelivery($order); // reverting a delivered order removes its bill entries
        }
        $order->update($data);
        return response()->json($order->fresh(['items', 'employee.user']));
    }

    /** PATCH /admin/shop-orders/{order}/assign — give the order to a delivery employee (null = unassign) */
    public function assign(Request $request, ShopOrder $order): JsonResponse
    {
        $data = $request->validate(['employee_id' => 'nullable|integer|exists:employees,id']);
        if (in_array($order->status, ['delivered', 'cancelled'], true)) {
            return response()->json(['message' => 'This order is already ' . $order->status . '.'], 422);
        }
        $order->update([
            'employee_id' => $data['employee_id'] ?? null,
            'assigned_at' => isset($data['employee_id']) ? now() : null,
            'status'      => isset($data['employee_id']) && $order->status === 'new' ? 'confirmed' : $order->status,
        ]);
        return response()->json($order->fresh(['items', 'employee.user']));
    }

    /** POST /admin/shop-orders/{order}/deliver — admin marks delivered + payment (cash / online / monthly bill) */
    public function deliver(Request $request, ShopOrder $order, ShopOrderDeliveryService $delivery): JsonResponse
    {
        $data = $request->validate(ShopOrderDeliveryService::rules($order));
        $order = $delivery->deliver($order, $data, $request->file('screenshot'), $request->user(), null);
        return response()->json(['message' => 'Order delivered', 'order' => $order]);
    }
}
