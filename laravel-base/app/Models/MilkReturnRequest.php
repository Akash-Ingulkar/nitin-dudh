<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MilkReturnRequest extends Model
{
    use HasFactory;

    protected $fillable = [
        'employee_id', 'allocation_date',
        'cow_liters', 'buffalo_liters', 'total_liters',
        'reason', 'status', 'reviewed_by', 'reviewed_at',
        'admin_note', 'return_allocation_id',
    ];

    protected $casts = [
        'allocation_date' => 'date',
        'cow_liters'      => 'decimal:2',
        'buffalo_liters'  => 'decimal:2',
        'total_liters'    => 'decimal:2',
        'reviewed_at'     => 'datetime',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }

    public function reviewer()
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function returnAllocation()
    {
        return $this->belongsTo(EmployeeAllocation::class, 'return_allocation_id');
    }
}
