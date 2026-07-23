<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SupplyTransaction extends Model
{
    protected $fillable = [
        'supply_item_id',
        'transaction_type',
        'quantity',
        'unit_cost',
        'total_cost',
        'reference_number',
        'notes',
        'created_by',
    ];

    protected $casts = [
        'total_cost' => 'decimal:2',
        'unit_cost' => 'decimal:2',
        'quantity' => 'integer',
    ];

    public function supplyItem(): BelongsTo
    {
        return $this->belongsTo(SupplyItem::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
