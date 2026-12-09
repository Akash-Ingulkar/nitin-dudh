<?php

namespace App\Services;

use App\Models\Bill;
use App\Models\Customer;
use App\Models\Delivery;
use App\Models\Employee;
use App\Models\Payment;
use Carbon\Carbon;
use Illuminate\Support\Facades\Storage;

class ReportService
{
    /* ─────────────────────────────────────────────────────────────────
       REPORT DATA METHODS
    ───────────────────────────────────────────────────────────────── */

    public function getDailyReport(string $date): array
    {
        $deliveries = Delivery::with(['customer.user', 'employee.user'])
            ->whereDate('delivery_date', $date)
            ->get();

        $byEmployee = $deliveries->groupBy('employee_id')->map(function ($group) {
            $comp = $group->where('status', 'completed');
            return [
                'employee'          => $group->first()->employee?->user?->name ?? 'Unknown',
                'total'             => $group->count(),
                'completed'         => $comp->count(),
                'pending'           => $group->where('status', 'pending')->count(),
                'failed'            => $group->where('status', 'failed')->count(),
                'liters_delivered'  => round($comp->sum('delivered_liters'), 2),
                'cow_delivered'     => round($comp->sum('delivered_cow_liters'), 2),
                'buffalo_delivered' => round($comp->sum('delivered_buffalo_liters'), 2),
            ];
        })->values();

        return [
            'date'    => $date,
            'summary' => [
                'total'           => $deliveries->count(),
                'completed'       => $deliveries->where('status', 'completed')->count(),
                'pending'         => $deliveries->where('status', 'pending')->count(),
                'failed'          => $deliveries->where('status', 'failed')->count(),
                'total_allocated' => $deliveries->sum('allocated_liters'),
                'total_delivered' => $deliveries->where('status', 'completed')->sum('delivered_liters'),
            ],
            'by_employee' => $byEmployee,
        ];
    }

    public function getWeeklyReport(string $startDate): array
    {
        $endDate    = now()->parse($startDate)->addDays(6)->toDateString();
        $deliveries = Delivery::with(['employee.user'])
            ->whereBetween('delivery_date', [$startDate, $endDate])
            ->get();

        $daily = $deliveries->groupBy(fn($d) => $d->delivery_date->format('Y-m-d'))
            ->map(fn($g) => [
                'date'      => $g->first()->delivery_date->format('Y-m-d'),
                'completed' => $g->where('status', 'completed')->count(),
                'pending'   => $g->where('status', 'pending')->count(),
                'liters'    => round($g->where('status', 'completed')->sum('delivered_liters'), 2),
            ])->values();

        $byEmployee = $deliveries->groupBy('employee_id')->map(function ($group) {
            $comp = $group->where('status', 'completed');
            return [
                'employee'          => $group->first()->employee?->user?->name ?? 'Unknown',
                'total'             => $group->count(),
                'completed'         => $comp->count(),
                'failed'            => $group->where('status', 'failed')->count(),
                'liters_delivered'  => round($comp->sum('delivered_liters'), 2),
                'cow_delivered'     => round($comp->sum('delivered_cow_liters'), 2),
                'buffalo_delivered' => round($comp->sum('delivered_buffalo_liters'), 2),
            ];
        })->values();

        return [
            'start_date'      => $startDate,
            'end_date'        => $endDate,
            'summary'         => [
                'total_deliveries' => $deliveries->count(),
                'completed'        => $deliveries->where('status', 'completed')->count(),
                'total_liters'     => round($deliveries->where('status', 'completed')->sum('delivered_liters'), 2),
            ],
            'daily_breakdown' => $daily,
            'by_employee'     => $byEmployee,
        ];
    }

    public function getMonthlyReport(string $month): array
    {
        $bills    = Bill::with('customer.user')->where('billing_month', $month)->get();
        $payments = Payment::where('status', 'success')
            ->whereMonth('payment_date', substr($month, 5, 2))
            ->whereYear('payment_date', substr($month, 0, 4))
            ->get();

        $deliveries = Delivery::where('delivery_date', 'like', "$month%")->get();
        $daily = $deliveries->groupBy(fn($d) => $d->delivery_date->format('Y-m-d'))
            ->map(fn($g) => [
                'date'      => $g->first()->delivery_date->format('Y-m-d'),
                'completed' => $g->where('status', 'completed')->count(),
                'liters'    => $g->where('status', 'completed')->sum('delivered_liters'),
            ])->values();

        $employees = Employee::with('user')->get()->map(function ($emp) use ($deliveries) {
            $empDel = $deliveries->where('employee_id', $emp->id);
            $comp   = $empDel->where('status', 'completed');
            return [
                'employee'             => $emp->user->name,
                'total'                => $empDel->count(),
                'deliveries_completed' => $comp->count(),
                'liters_delivered'     => round($comp->sum('delivered_liters'), 2),
                'cow_delivered'        => round($comp->sum('delivered_cow_liters'), 2),
                'buffalo_delivered'    => round($comp->sum('delivered_buffalo_liters'), 2),
            ];
        })->filter(fn($e) => $e['total'] > 0)->values();

        return [
            'month'     => $month,
            'billing'   => [
                'total_bills'  => $bills->count(),
                'total_amount' => $bills->sum('grand_total'),
                'collected'    => $payments->sum('amount'),
                'pending'      => $bills->sum('outstanding_balance'),
                'paid_bills'   => $bills->where('status', 'paid')->count(),
            ],
            'employee_performance' => $employees,
            'daily_deliveries'     => $daily,
            'top_outstanding'      => $bills->sortByDesc('outstanding_balance')->take(10)->values(),
        ];
    }

    /* ─────────────────────────────────────────────────────────────────
       EXPORT TO CSV/EXCEL
       Uses PHP's built-in CSV so no extra package is needed at runtime.
       The file is streamed directly — no temp file created.
    ───────────────────────────────────────────────────────────────── */

    public function exportToExcel(string $type, array $params)
    {
        $filename = "nitin-dugdhalay-{$type}-" . now()->format('Y-m-d') . ".csv";
        $rows     = $this->getExportRows($type, $params);

        // Stream CSV directly to browser
        $headers = [
            'Content-Type'              => 'text/csv; charset=UTF-8',
            'Content-Disposition'       => "attachment; filename=\"{$filename}\"",
            'Cache-Control'             => 'no-store, no-cache',
            'Pragma'                    => 'no-cache',
        ];

        $callback = function () use ($rows) {
            $out = fopen('php://output', 'w');
            // UTF-8 BOM so Excel opens it correctly
            fwrite($out, "\xEF\xBB\xBF");
            foreach ($rows as $row) {
                fputcsv($out, $row);
            }
            fclose($out);
        };

        return response()->stream($callback, 200, $headers);
    }

    private function getExportRows(string $type, array $params): array
    {
        switch ($type) {
            case 'daily':
                $date = $params['date'] ?? today()->toDateString();
                $rows = [['Date', 'Customer', 'Employee', 'Allocated (L)', 'Delivered (L)', 'Status', 'Delivery Time']];
                Delivery::with(['customer.user', 'employee.user'])
                    ->whereDate('delivery_date', $date)
                    ->get()
                    ->each(function ($d) use (&$rows) {
                        $rows[] = [
                            $d->delivery_date->format('Y-m-d'),
                            $d->customer?->user?->name ?? '',
                            $d->employee?->user?->name ?? '',
                            $d->allocated_liters,
                            $d->delivered_liters ?? 0,
                            $d->status,
                            $d->delivered_at?->format('h:i A') ?? '',
                        ];
                    });
                return $rows;

            case 'weekly':
                $start = $params['start_date'] ?? now()->startOfWeek()->toDateString();
                $end   = now()->parse($start)->addDays(6)->toDateString();
                $rows  = [['Date', 'Customer', 'Employee', 'Allocated (L)', 'Delivered (L)', 'Status']];
                Delivery::with(['customer.user', 'employee.user'])
                    ->whereBetween('delivery_date', [$start, $end])
                    ->get()
                    ->each(function ($d) use (&$rows) {
                        $rows[] = [
                            $d->delivery_date->format('Y-m-d'),
                            $d->customer?->user?->name ?? '',
                            $d->employee?->user?->name ?? '',
                            $d->allocated_liters,
                            $d->delivered_liters ?? 0,
                            $d->status,
                        ];
                    });
                return $rows;

            case 'monthly':
                $month = $params['month'] ?? now()->format('Y-m');
                $rows  = [['Month', 'Customer', 'Phone', 'Total Litres', 'Rate/L', 'Grand Total', 'Paid', 'Outstanding', 'Status', 'Due Date']];
                Bill::with('customer.user')
                    ->where('billing_month', $month)
                    ->get()
                    ->each(function ($b) use (&$rows) {
                        $rows[] = [
                            $b->billing_month,
                            $b->customer?->user?->name ?? '',
                            $b->customer?->user?->phone ?? '',
                            $b->total_liters,
                            $b->rate_per_liter,
                            $b->grand_total,
                            $b->paid_amount,
                            $b->outstanding_balance,
                            $b->status,
                            $b->due_date?->format('Y-m-d') ?? '',
                        ];
                    });
                return $rows;

            case 'payments':
                $rows = [['Payment Date', 'Customer', 'Billing Month', 'Amount (₹)', 'Method', 'Status', 'Transaction ID']];
                Payment::with(['customer.user', 'bill'])
                    ->where('status', 'success')
                    ->latest()
                    ->get()
                    ->each(function ($p) use (&$rows) {
                        $rows[] = [
                            $p->payment_date?->format('Y-m-d') ?? '',
                            $p->customer?->user?->name ?? '',
                            $p->bill?->billing_month ?? '',
                            $p->amount,
                            $p->payment_method,
                            $p->status,
                            $p->transaction_id ?? '',
                        ];
                    });
                return $rows;

            case 'customers':
                $rows = [['Name', 'Email', 'Phone', 'Address', 'Assigned Employee', 'Daily Litres', 'Status']];
                Customer::with(['user', 'employee.user'])
                    ->get()
                    ->each(function ($c) use (&$rows) {
                        $rows[] = [
                            $c->user?->name ?? '',
                            $c->user?->email ?? '',
                            $c->user?->phone ?? '',
                            $c->address ?? '',
                            $c->employee?->user?->name ?? 'Unassigned',
                            $c->daily_liters,
                            $c->account_status,
                        ];
                    });
                return $rows;

            case 'customer_grid':
                return $this->getCustomerGridExportRows($params);

            default:
                return [['No data']];
        }
    }

    /** Builds the "all customers" pivot CSV: one row per customer, one column per
     *  day in the selected period, liters delivered per cell ('X' if not delivered),
     *  plus a running total column — the same data as the on-screen grid. */
    private function getCustomerGridExportRows(array $params): array
    {
        $period = $params['period'] ?? 'monthly';

        if ($period === 'daily') {
            $date      = $params['date'] ?? today()->toDateString();
            $startDate = $endDate = $date;
        } elseif ($period === 'weekly') {
            $startDate = $params['start_date'] ?? now()->startOfWeek(Carbon::MONDAY)->toDateString();
            $endDate   = Carbon::parse($startDate)->addDays(6)->toDateString();
        } else {
            $month     = $params['month'] ?? now()->format('Y-m');
            $startDate = Carbon::parse($month . '-01')->startOfMonth()->toDateString();
            $endDate   = Carbon::parse($month . '-01')->endOfMonth()->toDateString();
        }

        $dateKeys = [];
        $cursor   = Carbon::parse($startDate);
        $end      = Carbon::parse($endDate);
        while ($cursor->lte($end)) {
            $dateKeys[] = $cursor->format('Y-m-d');
            $cursor->addDay();
        }

        $customers = Customer::with(['user', 'line'])
            ->when($params['line_id'] ?? null, fn($q, $lineId) => $q->where('line_id', $lineId))
            ->orderBy('line_id')->orderBy('sequence_no')
            ->get();

        $deliveriesByCustomer = Delivery::whereIn('customer_id', $customers->pluck('id'))
            ->whereBetween('delivery_date', [$startDate, $endDate])
            ->get()
            ->groupBy('customer_id');

        $rows   = [];
        $header = array_merge(['Customer', 'Line'], $dateKeys, ['Total Cow (L)', 'Total Buffalo (L)', 'Total (L)']);
        $rows[] = $header;

        foreach ($customers as $customer) {
            $byDate = ($deliveriesByCustomer->get($customer->id) ?? collect())
                ->keyBy(fn ($d) => $d->delivery_date->format('Y-m-d'));

            $row       = [$customer->user?->name ?? '', $customer->line?->name ?? ''];
            $totalCow  = 0.0;
            $totalBuf  = 0.0;
            foreach ($dateKeys as $date) {
                $d = $byDate->get($date);
                if ($d && $d->status === 'completed') {
                    $cow      = round((float) $d->delivered_cow_liters, 2);
                    $buffalo  = round((float) $d->delivered_buffalo_liters, 2);
                    $totalCow += $cow;
                    $totalBuf += $buffalo;
                    // Encode both types in one cell, e.g. "1C", "0.5B", or "1C/0.5B" when mixed
                    $parts = [];
                    if ($cow > 0)     $parts[] = "{$cow}C";
                    if ($buffalo > 0) $parts[] = "{$buffalo}B";
                    $row[] = $parts ? implode('/', $parts) : 0;
                } else {
                    $row[] = 'X';
                }
            }
            $row[]  = round($totalCow, 2);
            $row[]  = round($totalBuf, 2);
            $row[]  = round($totalCow + $totalBuf, 2);
            $rows[] = $row;
        }

        return $rows;
    }

    /* ─────────────────────────────────────────────────────────────────
       BACKUP  —  streams a JSON backup directly as a download
    ───────────────────────────────────────────────────────────────── */

    public function createBackup(): \Symfony\Component\HttpFoundation\StreamedResponse
    {
        $filename = 'nitin-dugdhalay-backup-' . now()->format('Y-m-d-H-i-s') . '.json';

        $data = [
            'exported_at' => now()->toISOString(),
            'customers'   => Customer::with('user')->get()->toArray(),
            'employees'   => Employee::with('user')->get()->toArray(),
            'bills'       => Bill::all()->toArray(),
            'payments'    => Payment::all()->toArray(),
            'deliveries'  => Delivery::whereDate('delivery_date', '>=', now()->subDays(90))->get()->toArray(),
        ];

        $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);

        $headers = [
            'Content-Type'        => 'application/json; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
            'Content-Length'      => strlen($json),
            'Cache-Control'       => 'no-store',
        ];

        return response()->stream(function () use ($json) {
            echo $json;
        }, 200, $headers);
    }
}
