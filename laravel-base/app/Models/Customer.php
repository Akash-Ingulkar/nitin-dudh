<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Customer extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'user_id', 'address', 'employee_id', 'line_id', 'sequence_no',
        'daily_liters', 'cow_liters', 'buffalo_liters', 'account_status', 'notes',
        'latitude', 'longitude', 'location_url',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }

    public function line()
    {
        return $this->belongsTo(DeliveryLine::class, 'line_id');
    }

    public function deliveries()
    {
        return $this->hasMany(Delivery::class);
    }

    public function productSales()
    {
        return $this->hasMany(ProductSale::class);
    }

    public function bills()
    {
        return $this->hasMany(Bill::class);
    }

    public function payments()
    {
        return $this->hasMany(Payment::class);
    }

    public function getOutstandingBalanceAttribute(): float
    {
        return $this->bills()
            ->whereIn('status', ['generated', 'sent', 'partially_paid'])
            ->sum('outstanding_balance');
    }

    public function getCurrentBill()
    {
        return $this->bills()
            ->where('billing_month', now()->format('Y-m'))
            ->first();
    }
}
