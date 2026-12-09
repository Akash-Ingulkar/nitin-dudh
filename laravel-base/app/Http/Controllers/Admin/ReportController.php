<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Bill;
use App\Models\Customer;
use App\Models\Delivery;
use App\Models\Employee;
use App\Models\Payment;
use Carbon\Carbon;
use App\Services\ReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function __construct(private ReportService $reportService) {}

    public function dashboard(): JsonResponse
    {
        $today = today()->toDateString();
        $thisMonth = now()->format('Y-m');

        return response()->json([
            'today' => [
                'total_deliveries' => Delivery::whereDate('delivery_date', $today)->count(),
                'completed' => Delivery::whereDate('delivery_date', $today)->where('status', 'completed')->count(),
                'pending' => Delivery::whereDate('delivery_date', $today)->where('status', 'pending')->count(),
                'liters_delivered' => Delivery::whereDate('delivery_date', $today)->where('status', 'completed')->sum('delivered_liters'),
            ],
            'this_month' => [
                'total_bills' => Bill::where('billing_month', $thisMonth)->count(),
                'collected' => Payment::where('status', 'success')
                    ->whereMonth('payment_date', now()->month)->sum('amount'),
                'pending_dues' => Bill::whereIn('status', ['sent', 'partially_paid', 'generated'])
                    ->sum('outstanding_balance'),
            ],
            'totals' => [
                'employees' => Employee::count(),
                'customers' => Customer::where('account_status', 'active')->count(),
            ],
        ]);
    }

    /** Paginated delivery records with filters — used by Today's Deliveries admin page */
    public function deliveries(Request $request): JsonResponse
    {
        $date       = $request->date       ?? today()->toDateString();
        $status     = $request->status;
        $employeeId = $request->employee_id;
        $search     = $request->search;
        $customerId = $request->customer_id;
        // month=YYYY-MM → every delivery in that month (used by the month-wise edit page)
        $month      = preg_match('/^\d{4}-\d{2}$/', (string) $request->month) ? $request->month : null;

        if ($month) {
            $start = Carbon::createFromFormat('Y-m-d', $month . '-01')->startOfMonth();
            $deliveries = Delivery::with(['customer.user', 'employee.user'])
                ->whereBetween('delivery_date', [$start->toDateString(), $start->copy()->endOfMonth()->toDateString()])
                ->when($customerId, fn($q) => $q->where('customer_id', $customerId))
                ->when($status,     fn($q) => $q->where('status', $status))
                ->when($employeeId, fn($q) => $q->where('employee_id', $employeeId))
                ->orderBy('delivery_date')->orderBy('id')
                ->get();

            $completed = $deliveries->where('status', 'completed');
            $bill = $customerId
                ? Bill::where('customer_id', $customerId)->where('billing_month', $month)->first(['id', 'status', 'total_amount'])
                : null;

            return response()->json([
                'month'      => $month,
                'summary'    => [
                    'total'                   => $deliveries->count(),
                    'completed'               => $completed->count(),
                    'pending'                 => $deliveries->where('status', 'pending')->count(),
                    'failed'                  => $deliveries->where('status', 'failed')->count(),
                    'cancelled'               => $deliveries->where('status', 'skipped')->count(),
                    'total_delivered'         => $completed->sum('delivered_liters'),
                    'total_cow_delivered'     => $completed->sum('delivered_cow_liters'),
                    'total_buffalo_delivered' => $completed->sum('delivered_buffalo_liters'),
                ],
                'bill'       => $bill,
                'deliveries' => $deliveries,
            ]);
        }

        // Joined to customers so the list can follow the same route order
        // (line, then position in line) admin/employees already use elsewhere,
        // instead of an effectively random order within each status group.
        $query = Delivery::with(['customer.user', 'employee.user'])
            ->select('deliveries.*')
            ->join('customers', 'deliveries.customer_id', '=', 'customers.id')
            ->whereDate('deliveries.delivery_date', $date)
            ->when($customerId, fn($q) => $q->where('deliveries.customer_id', $customerId))
            ->when($status,     fn($q) => $q->where('deliveries.status', $status))
            ->when($employeeId, fn($q) => $q->where('deliveries.employee_id', $employeeId))
            ->when($search,     fn($q) => $q->whereHas('customer.user', fn($u) =>
                $u->where('name', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%")
            ))
            ->orderByRaw("FIELD(deliveries.status,'pending','failed','completed','skipped')")
            ->orderBy('customers.line_id')
            ->orderBy('customers.sequence_no');

        $deliveries = $query->get();

        $completed = $deliveries->where('status', 'completed');

        $summary = [
            'total'                  => $deliveries->count(),
            'completed'              => $completed->count(),
            'pending'                => $deliveries->where('status', 'pending')->count(),
            'failed'                 => $deliveries->where('status', 'failed')->count(),
            'cancelled'              => $deliveries->where('status', 'skipped')->count(),
            'total_allocated'        => $deliveries->sum('allocated_liters'),
            'total_delivered'        => $completed->sum('delivered_liters'),
            'total_cow_delivered'    => $completed->sum('delivered_cow_liters'),
            'total_buffalo_delivered'=> $completed->sum('delivered_buffalo_liters'),
        ];

        return response()->json(['date' => $date, 'summary' => $summary, 'deliveries' => $deliveries]);
    }

    public function daily(Request $request): JsonResponse
    {
        $date = $request->date ?? today()->toDateString();
        return response()->json($this->reportService->getDailyReport($date));
    }

    public function weekly(Request $request): JsonResponse
    {
        $startDate = $request->start_date ?? now()->startOfWeek()->toDateString();
        return response()->json($this->reportService->getWeeklyReport($startDate));
    }

    public function monthly(Request $request): JsonResponse
    {
        $month = $request->month ?? now()->format('Y-m');
        return response()->json($this->reportService->getMonthlyReport($month));
    }

    public function exportExcel(Request $request)
    {
        $request->validate([
            'type'       => 'required|in:daily,weekly,monthly,payments,customers,customer_grid',
            'date'       => 'sometimes|date',
            'start_date' => 'sometimes|date',
            'month'      => 'sometimes|date_format:Y-m',
        ]);

        return $this->reportService->exportToExcel($request->type, $request->all());
    }

    public function backup(Request $request)
    {
        return $this->reportService->createBackup();
    }

    public function employeeReport(Request $request): JsonResponse
    {
        $employeeId = $request->employee_id;
        $period     = $request->period ?? 'monthly';

        if (!$employeeId) {
            return response()->json(['message' => 'employee_id is required'], 422);
        }

        $employee = Employee::with('user')->findOrFail($employeeId);

        $query = Delivery::with(['customer.user'])
            ->where('employee_id', $employeeId);

        if ($period === 'daily') {
            $date = $request->date ?? today()->toDateString();
            $query->whereDate('delivery_date', $date);
            $label    = Carbon::parse($date)->format('d M Y');
            $rangeKey = ['date' => $date];
        } elseif ($period === 'weekly') {
            $startDate = $request->start_date ?? now()->startOfWeek(Carbon::MONDAY)->toDateString();
            $endDate   = Carbon::parse($startDate)->addDays(6)->toDateString();
            $query->whereBetween('delivery_date', [$startDate, $endDate]);
            $label    = Carbon::parse($startDate)->format('d M') . ' – ' . Carbon::parse($endDate)->format('d M Y');
            $rangeKey = ['start_date' => $startDate, 'end_date' => $endDate];
        } else {
            $month = $request->month ?? now()->format('Y-m');
            $query->where('delivery_date', 'like', "$month%");
            $label    = Carbon::parse($month . '-01')->format('F Y');
            $rangeKey = ['month' => $month];
        }

        $deliveries = $query->orderBy('delivery_date', 'desc')->orderBy('id', 'desc')->get();
        $completed  = $deliveries->where('status', 'completed');

        // Daily breakdown for chart
        $dailyBreakdown = $deliveries->groupBy(fn($d) => $d->delivery_date->format('Y-m-d'))
            ->map(fn($g) => [
                'date'             => $g->first()->delivery_date->format('Y-m-d'),
                'completed'        => $g->where('status', 'completed')->count(),
                'pending'          => $g->where('status', 'pending')->count(),
                'failed'           => $g->where('status', 'failed')->count(),
                'liters_delivered' => round($g->where('status', 'completed')->sum('delivered_liters'), 2),
            ])->values();

        return response()->json([
            'employee'        => [
                'id'    => $employee->id,
                'name'  => $employee->user->name,
                'phone' => $employee->user->phone ?? '',
                'email' => $employee->user->email ?? '',
            ],
            'period'          => $period,
            'label'           => $label,
            'range'           => $rangeKey,
            'summary'         => [
                'total'             => $deliveries->count(),
                'completed'         => $completed->count(),
                'pending'           => $deliveries->where('status', 'pending')->count(),
                'failed'            => $deliveries->where('status', 'failed')->count(),
                'liters_delivered'  => round($completed->sum('delivered_liters'), 2),
                'cow_delivered'     => round($completed->sum('delivered_cow_liters'), 2),
                'buffalo_delivered' => round($completed->sum('delivered_buffalo_liters'), 2),
            ],
            'daily_breakdown' => $dailyBreakdown,
            'deliveries'      => $deliveries,
        ]);
    }

    /** GET /admin/reports/customer — day-by-day delivery record for one customer, with gaps
     *  (days no delivery was ever allocated) counted as not-delivered same as pending/failed. */
    public function customerReport(Request $request): JsonResponse
    {
        $customerId = $request->customer_id;
        $period     = $request->period ?? 'monthly';

        if (!$customerId) {
            return response()->json(['message' => 'customer_id is required'], 422);
        }

        $customer = Customer::with(['user', 'line'])->findOrFail($customerId);

        if ($period === 'daily') {
            $date      = $request->date ?? today()->toDateString();
            $startDate = $endDate = $date;
            $label     = Carbon::parse($date)->format('d M Y');
            $rangeKey  = ['date' => $date];
        } elseif ($period === 'weekly') {
            $startDate = $request->start_date ?? now()->startOfWeek(Carbon::MONDAY)->toDateString();
            $endDate   = Carbon::parse($startDate)->addDays(6)->toDateString();
            $label     = Carbon::parse($startDate)->format('d M') . ' – ' . Carbon::parse($endDate)->format('d M Y');
            $rangeKey  = ['start_date' => $startDate, 'end_date' => $endDate];
        } else {
            $month     = $request->month ?? now()->format('Y-m');
            $startDate = Carbon::parse($month . '-01')->startOfMonth()->toDateString();
            $endDate   = Carbon::parse($month . '-01')->endOfMonth()->toDateString();
            $label     = Carbon::parse($month . '-01')->format('F Y');
            $rangeKey  = ['month' => $month];
        }

        $deliveries = Delivery::where('customer_id', $customerId)
            ->whereBetween('delivery_date', [$startDate, $endDate])
            ->get()
            ->keyBy(fn ($d) => $d->delivery_date->format('Y-m-d'));

        // Walk every calendar day in the range so a day with no allocation at all
        // (admin never ran allocation that day) still shows up as not-delivered,
        // not silently missing from the report.
        $days   = [];
        $cursor = Carbon::parse($startDate);
        $end    = Carbon::parse($endDate);
        while ($cursor->lte($end)) {
            $key = $cursor->format('Y-m-d');
            $d   = $deliveries->get($key);
            $days[] = [
                'date'              => $key,
                'day'               => $cursor->day,
                'weekday'           => $cursor->format('D'),
                'status'            => $d->status ?? 'not_scheduled',
                'delivered_cow'     => $d && $d->status === 'completed' ? (float) $d->delivered_cow_liters : 0,
                'delivered_buffalo' => $d && $d->status === 'completed' ? (float) $d->delivered_buffalo_liters : 0,
                'delivered_liters'  => $d && $d->status === 'completed' ? (float) $d->delivered_liters : 0,
                'notes'             => $d->notes ?? null,
            ];
            $cursor->addDay();
        }

        $daysCollection = collect($days);
        $completedDays  = $daysCollection->where('status', 'completed');

        return response()->json([
            'customer' => [
                'id'        => $customer->id,
                'name'      => $customer->user->name,
                'phone'     => $customer->user->phone ?? '',
                'address'   => $customer->address ?? '',
                'line_name' => $customer->line->name ?? null,
            ],
            'period'  => $period,
            'label'   => $label,
            'range'   => $rangeKey,
            'summary' => [
                'total_days'         => $daysCollection->count(),
                'delivered_days'     => $completedDays->count(),
                'not_delivered_days' => $daysCollection->count() - $completedDays->count(),
                'liters_delivered'   => round($completedDays->sum('delivered_liters'), 2),
                'cow_delivered'      => round($completedDays->sum('delivered_cow'), 2),
                'buffalo_delivered'  => round($completedDays->sum('delivered_buffalo'), 2),
            ],
            'days' => $days,
        ]);
    }

    /** GET /admin/reports/customer-all — same day-by-day breakdown as customerReport(), but
     *  pivoted across every customer at once (one sheet: customers as rows, days as columns). */
    public function customerReportAll(Request $request): JsonResponse
    {
        $period = $request->period ?? 'monthly';

        if ($period === 'daily') {
            $date      = $request->date ?? today()->toDateString();
            $startDate = $endDate = $date;
            $label     = Carbon::parse($date)->format('d M Y');
            $rangeKey  = ['date' => $date];
        } elseif ($period === 'weekly') {
            $startDate = $request->start_date ?? now()->startOfWeek(Carbon::MONDAY)->toDateString();
            $endDate   = Carbon::parse($startDate)->addDays(6)->toDateString();
            $label     = Carbon::parse($startDate)->format('d M') . ' – ' . Carbon::parse($endDate)->format('d M Y');
            $rangeKey  = ['start_date' => $startDate, 'end_date' => $endDate];
        } else {
            $month     = $request->month ?? now()->format('Y-m');
            $startDate = Carbon::parse($month . '-01')->startOfMonth()->toDateString();
            $endDate   = Carbon::parse($month . '-01')->endOfMonth()->toDateString();
            $label     = Carbon::parse($month . '-01')->format('F Y');
            $rangeKey  = ['month' => $month];
        }

        $dates  = [];
        $cursor = Carbon::parse($startDate);
        $end    = Carbon::parse($endDate);
        while ($cursor->lte($end)) {
            $dates[] = [
                'date'    => $cursor->format('Y-m-d'),
                'day'     => $cursor->day,
                'weekday' => $cursor->format('D'),
            ];
            $cursor->addDay();
        }
        $dateKeys = collect($dates)->pluck('date');

        $customers = Customer::with(['user', 'line'])
            ->when($request->line_id, fn($q) => $q->where('line_id', $request->line_id))
            ->orderBy('line_id')->orderBy('sequence_no')
            ->get();

        $deliveriesByCustomer = Delivery::whereIn('customer_id', $customers->pluck('id'))
            ->whereBetween('delivery_date', [$startDate, $endDate])
            ->get()
            ->groupBy('customer_id');

        $rows = $customers->map(function ($customer) use ($dateKeys, $deliveriesByCustomer) {
            $byDate = ($deliveriesByCustomer->get($customer->id) ?? collect())
                ->keyBy(fn ($d) => $d->delivery_date->format('Y-m-d'));

            $totalLiters = 0.0;
            $totalCow    = 0.0;
            $totalBuf    = 0.0;
            $delivered   = 0;

            $days = $dateKeys->map(function ($date) use ($byDate, &$totalLiters, &$totalCow, &$totalBuf, &$delivered) {
                $d = $byDate->get($date);
                $isCompleted = $d && $d->status === 'completed';
                if ($isCompleted) {
                    $delivered++;
                    $totalLiters += (float) $d->delivered_liters;
                    $totalCow    += (float) $d->delivered_cow_liters;
                    $totalBuf    += (float) $d->delivered_buffalo_liters;
                }
                return [
                    'status' => $d->status ?? 'not_scheduled',
                    'liters' => $isCompleted ? round((float) $d->delivered_liters, 2) : null,
                    'cow'    => $isCompleted ? round((float) $d->delivered_cow_liters, 2) : null,
                    'buffalo'=> $isCompleted ? round((float) $d->delivered_buffalo_liters, 2) : null,
                ];
            })->values();

            return [
                'customer_id'        => $customer->id,
                'name'               => $customer->user->name,
                'line_name'          => $customer->line->name ?? null,
                'days'               => $days,
                'delivered_days'     => $delivered,
                'not_delivered_days' => $dateKeys->count() - $delivered,
                'total_liters'       => round($totalLiters, 2),
                'total_cow'          => round($totalCow, 2),
                'total_buffalo'      => round($totalBuf, 2),
            ];
        })->values();

        return response()->json([
            'period'  => $period,
            'label'   => $label,
            'range'   => $rangeKey,
            'dates'   => $dates,
            'customers' => $rows,
            'summary' => [
                'total_customers'    => $customers->count(),
                'grand_total_liters' => round($rows->sum('total_liters'), 2),
            ],
        ]);
    }

    public function deliveryTrend(Request $request): JsonResponse
    {
        $days = $request->days ?? 30;

        $data = Delivery::selectRaw('DATE(delivery_date) as date, COUNT(*) as total,
            SUM(CASE WHEN status = "completed" THEN 1 ELSE 0 END) as completed,
            SUM(delivered_liters) as liters')
            ->where('delivery_date', '>=', now()->subDays($days))
            ->groupBy('date')
            ->orderBy('date')
            ->get();

        return response()->json($data);
    }

    /** GET /admin/reports/payment-collection — billing-month payment tracking report */
    public function paymentCollection(Request $request): JsonResponse
    {
        $month = $request->month ?? now()->format('Y-m');

        $bills = Bill::with('customer.user', 'customer.line')
            ->where('billing_month', $month)
            ->get();

        $payments = Payment::with(['collectedByEmployee.user', 'recordedBy', 'bill.customer.user'])
            ->whereIn('bill_id', $bills->pluck('id'))
            ->where('status', 'success')
            ->orderByDesc('payment_date')
            ->get();

        $customers = $bills->map(fn ($bill) => [
            'bill_id'             => $bill->id,
            'customer_id'         => $bill->customer_id,
            'name'                => $bill->customer->user->name ?? '—',
            'phone'               => $bill->customer->user->phone ?? null,
            'line_id'             => $bill->customer->line_id,
            'line_name'           => $bill->customer->line->name ?? 'Unassigned',
            'sequence_no'         => $bill->customer->sequence_no,
            'grand_total'         => (float) $bill->grand_total,
            'paid_amount'         => (float) $bill->paid_amount,
            'outstanding_balance' => (float) $bill->outstanding_balance,
            'status'              => $bill->status,
        ])->sortBy([['line_name', 'asc'], ['sequence_no', 'asc'], ['name', 'asc']])->values();

        $employeePayments = $payments->whereNotNull('collected_by_employee_id');
        $adminPayments    = $payments->whereNull('collected_by_employee_id');

        $employeeCollections = $employeePayments->groupBy('collected_by_employee_id')
            ->map(fn ($group) => [
                'employee_id'     => $group->first()->collected_by_employee_id,
                'name'            => $group->first()->collectedByEmployee->user->name ?? '—',
                'phone'           => $group->first()->collectedByEmployee->user->phone ?? null,
                'total_collected' => round((float) $group->sum('amount'), 2),
                'payments_count'  => $group->count(),
            ])
            ->sortByDesc('total_collected')
            ->values();

        $transactions = $payments->map(fn ($p) => [
            'id'              => $p->id,
            'date'            => $p->payment_date,
            'customer_name'   => $p->bill->customer->user->name ?? '—',
            'customer_phone'  => $p->bill->customer->user->phone ?? null,
            'amount'          => (float) $p->amount,
            'payment_method'  => $p->payment_method,
            'collected_by'    => $p->collectedByEmployee
                ? $p->collectedByEmployee->user->name ?? '—'
                : 'Admin',
            'collected_role'  => $p->collectedByEmployee ? 'employee' : 'admin',
            'recorded_by'     => $p->recordedBy->name ?? '—',
            'notes'           => $p->notes,
        ])->values();

        return response()->json([
            'month'   => $month,
            'summary' => [
                'total_bills'             => $bills->count(),
                'paid_bills'              => $bills->where('status', 'paid')->count(),
                'unpaid_bills'            => $bills->where('outstanding_balance', '>', 0)->count(),
                'total_billed'            => round((float) $bills->sum('grand_total'), 2),
                'total_collected'         => round((float) $bills->sum('paid_amount'), 2),
                'total_outstanding'       => round((float) $bills->sum('outstanding_balance'), 2),
                'total_cash_by_employees' => round((float) $employeePayments->sum('amount'), 2),
                'total_admin_direct'      => round((float) $adminPayments->sum('amount'), 2),
            ],
            'employee_collections' => $employeeCollections,
            'customers'            => $customers,
            'transactions'         => $transactions,
        ]);
    }

    public function revenueTrend(Request $request): JsonResponse
    {
        $months = $request->months ?? 12;

        $data = Payment::selectRaw('DATE_FORMAT(payment_date, "%Y-%m") as month, SUM(amount) as revenue')
            ->where('status', 'success')
            ->where('payment_date', '>=', now()->subMonths($months))
            ->groupBy('month')
            ->orderBy('month')
            ->get();

        return response()->json($data);
    }
}
