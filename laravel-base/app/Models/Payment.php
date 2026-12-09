<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Payment extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'bill_id', 'customer_id', 'amount', 'payment_method',
        'transaction_id', 'payment_date', 'status', 'receipt_url',
        'payment_photo', 'notes', 'recorded_by', 'collected_by_employee_id',
        'reviewed_by', 'reviewed_at', 'admin_note',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'payment_date' => 'datetime',
        'reviewed_at' => 'datetime',
    ];

    public function bill()
    {
        return $this->belongsTo(Bill::class);
    }

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    public function recordedBy()
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }

    public function collectedByEmployee()
    {
        return $this->belongsTo(Employee::class, 'collected_by_employee_id');
    }

    public function reviewedBy()
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    protected static function booted(): void
    {
        static::saved(function (Payment $payment) {
            if ($payment->status === 'success') {
                $payment->bill->updatePaidAmount();
            }
        });
    }
}
