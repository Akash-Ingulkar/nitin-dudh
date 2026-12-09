<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

class SystemSetting extends Model
{
    protected $fillable = ['key', 'value', 'group', 'description'];

    /** Get a single setting value, with optional default */
    public static function get(string $key, mixed $default = null): mixed
    {
        return Cache::remember("setting:{$key}", 300, function () use ($key, $default) {
            $row = static::where('key', $key)->first();
            return $row?->value ?? $default;
        });
    }

    /** Save/update a setting and clear its cache */
    public static function set(string $key, mixed $value, string $group = 'general'): void
    {
        static::updateOrCreate(
            ['key' => $key],
            ['value' => $value, 'group' => $group]
        );
        Cache::forget("setting:{$key}");
    }

    /** Bulk-save an array of ['key' => 'value'] pairs */
    public static function bulkSet(array $data, string $group = 'general'): void
    {
        foreach ($data as $key => $value) {
            static::set($key, $value, $group);
        }
    }

    /** Payment details printed on invoices: QR image path, UPI ID and payee name (for the "Pay" buttons) */
    public static function paymentInfo(): array
    {
        return [
            'payment_qr'       => static::get('payment_qr_code') ?: null,
            'payment_upi_id'   => static::get('payment_upi_id') ?: null,
            'payment_upi_name' => static::get('payment_upi_name') ?: (static::get('company_name') ?: config('app.name')),
        ];
    }

    /** Get all settings for a group as a key-value array */
    public static function group(string $group): array
    {
        return static::where('group', $group)
            ->pluck('value', 'key')
            ->toArray();
    }
}
