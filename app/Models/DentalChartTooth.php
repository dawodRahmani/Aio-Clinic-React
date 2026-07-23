<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DentalChartTooth extends Model
{
    protected $fillable = [
        'dental_chart_id',
        'tooth_number',
        'conditions',
        'surface_notes',
    ];

    protected $casts = [
        'conditions' => 'array',
    ];

    public function dentalChart(): BelongsTo
    {
        return $this->belongsTo(DentalChart::class);
    }
}
