<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EmployeeAllocation extends Model
{
    use HasFactory;

    protected $fillable = [
        'employee_id', 'allocation_date', 'allocated_liters',
        'cow_liters', 'buffalo_liters',
        'allocated_at', 'note', 'created_by',
    ];

    protected $casts = [
        'allocation_date'  => 'date',
        'allocated_liters' => 'decimal:2',
        'cow_liters'       => 'decimal:2',
        'buffalo_liters'   => 'decimal:2',
        'allocated_at'     => 'datetime',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }

    public function createdBy()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
