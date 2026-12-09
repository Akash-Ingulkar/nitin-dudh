<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Bill extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'customer_id', 'billing_month',
        'total_liters', 'cow_liters', 'buffalo_liters',
        'rate_per_liter', 'cow_rate', 'buffalo_rate',
        'subtotal', 'cow_subtotal', 'buffalo_subtotal', 'products_amount',
        'adjustments', 'total_amount', 'previous_due',
        'grand_total', 'paid_amount', 'outstanding_balance', 'due_date', 'status', 'notes',
        'public_token', 'emailed_at',
    ];

    // never expose the link token in normal API responses
    protected $hidden = ['public_token'];

    protected $casts = [
        'emailed_at'         => 'datetime',
        'due_date'           => 'date',
        'total_liters'       => 'decimal:2',
        'cow_liters'         => 'decimal:2',
        'buffalo_liters'     => 'decimal:2',
        'rate_per_liter'     => 'decimal:2',
        'cow_rate'           => 'decimal:2',
        'buffalo_rate'       => 'decimal:2',
        'subtotal'           => 'decimal:2',
        'cow_subtotal'       => 'decimal:2',
        'buffalo_subtotal'   => 'decimal:2',
        'products_amount'    => 'decimal:2',
        'adjustments'        => 'decimal:2',
        'total_amount'       => 'decimal:2',
        'previous_due'       => 'decimal:2',
        'grand_total'        => 'decimal:2',
        'paid_amount'        => 'decimal:2',
        'outstanding_balance' => 'decimal:2',
    ];

    /** Token for the customer's public invoice link; created on first use */
    public function publicToken(): string
    {
        if (! $this->public_token) {
            $this->public_token = \Illuminate\Support\Str::random(48);
            $this->saveQuietly();
        }
        return $this->public_token;
    }

    /** Link the customer opens to view this invoice (frontend page, no login needed) */
    public function publicUrl(): string
    {
        return rtrim(config('app.frontend_url'), '/') . '/invoice/' . $this->publicToken();
    }

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    /** Extra products (ghee, paneer…) the customer took during this bill's month */
    public function productSales()
    {
        return $this->hasMany(ProductSale::class, 'customer_id', 'customer_id')
            ->where('sale_date', 'like', $this->billing_month . '%')
            ->orderBy('sale_date');
    }

    public function payments()
    {
        return $this->hasMany(Payment::class);
    }

    public function updatePaidAmount(): void
    {
        $this->paid_amount         = $this->payments()->where('status', 'success')->sum('amount');
        $this->outstanding_balance = $this->grand_total - $this->paid_amount;
        // outstanding can be negative — means customer paid in advance; carry to next month

        if ($this->outstanding_balance <= 0) {
            $this->status = 'paid';
        } elseif ($this->paid_amount > 0) {
            $this->status = 'partially_paid';
        }

        $this->save();

        // Push the updated balance into the next month's bill (if it already exists)
        app(\App\Services\BillingService::class)->propagateToNextBill($this);
    }

    public function recalculateTotals(): void
    {
        $this->cow_subtotal     = $this->cow_liters     * $this->cow_rate;
        $this->buffalo_subtotal = $this->buffalo_liters * $this->buffalo_rate;
        $this->subtotal         = $this->cow_subtotal + $this->buffalo_subtotal;
        $this->total_amount     = $this->subtotal + $this->products_amount + $this->adjustments;
        $this->grand_total      = $this->total_amount + $this->previous_due;
        $this->outstanding_balance = $this->grand_total - $this->paid_amount;
        $this->save();
    }
}
