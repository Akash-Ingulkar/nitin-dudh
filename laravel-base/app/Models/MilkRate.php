<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MilkRate extends Model
{
    protected $fillable = ['type', 'rate_per_liter', 'effective_from'];

    protected $casts = [
        'effective_from' => 'date',
        'rate_per_liter' => 'decimal:2',
    ];

    /**
     * Get the active rate for a milk type on a given date.
     * Returns the most recently set rate whose effective_from <= $date.
     */
    public static function rateForDate(string $type, string $date): float
    {
        return (float) static::where('type', $type)
            ->where('effective_from', '<=', $date)
            ->orderByDesc('effective_from')
            ->value('rate_per_liter') ?? 0.0;
    }

    /** Get both current rates as an associative array. */
    public static function currentRates(): array
    {
        $today = now()->toDateString();
        return [
            'cow'     => static::rateForDate('cow', $today),
            'buffalo' => static::rateForDate('buffalo', $today),
        ];
    }
}
