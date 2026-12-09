<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Delivery extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'customer_id', 'employee_id', 'delivery_date',
        'allocated_liters', 'cow_liters', 'buffalo_liters',
        'delivered_liters', 'delivered_cow_liters', 'delivered_buffalo_liters',
        'status', 'delivered_at', 'notes',
    ];

    protected $casts = [
        'employee_id'            => 'integer',
        'customer_id'            => 'integer',
        'delivery_date'          => 'date',
        'delivered_at'           => 'datetime',
        'allocated_liters'       => 'decimal:2',
        'cow_liters'             => 'decimal:2',
        'buffalo_liters'         => 'decimal:2',
        'delivered_liters'       => 'decimal:2',
        'delivered_cow_liters'   => 'decimal:2',
        'delivered_buffalo_liters' => 'decimal:2',
    ];

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }

    public function scopeToday($query)
    {
        return $query->whereDate('delivery_date', today());
    }

    public function scopeCompleted($query)
    {
        return $query->where('status', 'completed');
    }

    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }

    public function scopeForMonth($query, string $month)
    {
        return $query->where('delivery_date', 'like', "$month%");
    }
}
