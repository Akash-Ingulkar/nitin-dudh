<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ProductSale extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'customer_id', 'product_id', 'product_name', 'unit', 'quantity', 'unit_price', 'amount',
        'sale_date', 'employee_id', 'shop_order_id', 'created_by', 'notes',
    ];

    protected $casts = [
        'sale_date'  => 'date:Y-m-d',
        'quantity'   => 'decimal:2',
        'unit_price' => 'decimal:2',
        'amount'     => 'decimal:2',
    ];

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    public function product()
    {
        return $this->belongsTo(Product::class);
    }

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function scopeForMonth($query, string $month)
    {
        return $query->where('sale_date', 'like', "$month%");
    }

    /** Total product amount for a customer in a billing month (YYYY-MM) */
    public static function monthTotal(int $customerId, string $month): float
    {
        return round((float) static::where('customer_id', $customerId)->forMonth($month)->sum('amount'), 2);
    }
}
