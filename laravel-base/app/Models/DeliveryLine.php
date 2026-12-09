<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DeliveryLine extends Model
{
    use HasFactory;

    protected $fillable = ['name', 'description', 'employee_id', 'is_active'];

    protected $casts = ['is_active' => 'boolean'];

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }

    public function customers()
    {
        return $this->hasMany(Customer::class, 'line_id')->orderBy('sequence_no');
    }
}
