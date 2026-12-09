<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ShopOrderItem extends Model
{
    protected $fillable = ['shop_order_id', 'product_id', 'product_name', 'unit', 'price', 'quantity', 'amount'];

    protected $casts = [
        'price'    => 'decimal:2',
        'amount'   => 'decimal:2',
        'quantity' => 'integer',
    ];
}
