<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LabService extends Model
{
    protected $fillable = [
        'laboratory_id',
        'service_name',
        'service_code',
        'description',
        'unit_price',
        'estimated_days',
        'is_active',
    ];

    public function laboratory(): BelongsTo
    {
        return $this->belongsTo(Laboratory::class);
    }
}
