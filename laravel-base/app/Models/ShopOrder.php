<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ShopOrder extends Model
{
    protected $fillable = [
        'order_no', 'customer_id', 'employee_id', 'assigned_at', 'customer_name', 'phone', 'address',
        'delivery_date', 'notes', 'total', 'status', 'admin_note',
        'payment_mode', 'paid_amount', 'payment_ref', 'payment_screenshot', 'delivered_at', 'delivered_by',
    ];

    protected $casts = [
        'delivery_date' => 'date:Y-m-d',
        'total'         => 'decimal:2',
        'paid_amount'   => 'decimal:2',
        'assigned_at'   => 'datetime',
        'delivered_at'  => 'datetime',
    ];

    public function items(): HasMany
    {
        return $this->hasMany(ShopOrderItem::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function deliveredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'delivered_by');
    }

    /** Products added to the customer's monthly bill when this order was delivered on credit */
    public function productSales(): HasMany
    {
        return $this->hasMany(ProductSale::class);
    }
}
