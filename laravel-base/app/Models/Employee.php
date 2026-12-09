<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Employee extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'user_id', 'employee_code', 'address', 'joining_date',
        'default_cow_liters', 'default_buffalo_liters',
    ];

    protected $casts = [
        'joining_date'            => 'date',
        'default_cow_liters'      => 'decimal:2',
        'default_buffalo_liters'  => 'decimal:2',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function customers()
    {
        return $this->hasMany(Customer::class);
    }

    public function deliveryLines()
    {
        return $this->hasMany(DeliveryLine::class);
    }

    public function deliveries()
    {
        return $this->hasMany(Delivery::class);
    }

    public function allocations()
    {
        return $this->hasMany(EmployeeAllocation::class);
    }

    public function returnRequests()
    {
        return $this->hasMany(MilkReturnRequest::class);
    }

    public function todayAllocation()
    {
        return $this->hasOne(EmployeeAllocation::class)
            ->whereDate('allocation_date', today());
    }

    public function getTodayDeliveredLitersAttribute(): float
    {
        return $this->deliveries()
            ->whereDate('delivery_date', today())
            ->where('status', 'completed')
            ->sum('delivered_liters');
    }
}
