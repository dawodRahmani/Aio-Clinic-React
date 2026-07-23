<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SupplyItem extends Model
{
    protected $fillable = [
        'name',
        'category',
        'unit',
        'min_stock_level',
        'current_stock',
        'unit_cost',
        'supplier',
        'notes',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'unit_cost' => 'decimal:2',
        'min_stock_level' => 'integer',
        'current_stock' => 'integer',
    ];

    public function transactions(): HasMany
    {
        return $this->hasMany(SupplyTransaction::class);
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeLowStock($query)
    {
        return $query->whereColumn('current_stock', '<=', 'min_stock_level')
            ->where('is_active', true);
    }

    public function addStock(int $qty, float $cost, ?string $notes, int $userId): void
    {
        $totalCost = $qty * $cost;

        $this->increment('current_stock', $qty);

        SupplyTransaction::create([
            'supply_item_id' => $this->id,
            'transaction_type' => 'in',
            'quantity' => $qty,
            'unit_cost' => $cost,
            'total_cost' => $totalCost,
            'notes' => $notes,
            'created_by' => $userId,
        ]);
    }

    public function removeStock(int $qty, ?string $notes, int $userId): void
    {
        $totalCost = $qty * $this->unit_cost;

        $this->decrement('current_stock', $qty);

        SupplyTransaction::create([
            'supply_item_id' => $this->id,
            'transaction_type' => 'out',
            'quantity' => $qty,
            'unit_cost' => $this->unit_cost,
            'total_cost' => $totalCost,
            'notes' => $notes,
            'created_by' => $userId,
        ]);
    }
}
