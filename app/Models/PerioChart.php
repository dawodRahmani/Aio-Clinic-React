<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PerioChart extends Model
{
    protected $fillable = [
        'patient_id',
        'doctor_id',
        'chart_date',
        'notes',
    ];

    protected $casts = [
        'chart_date' => 'date',
    ];

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'doctor_id');
    }

    public function teeth(): HasMany
    {
        return $this->hasMany(PerioChartTooth::class);
    }

    public function scopeForPatient(Builder $query, int $patientId): Builder
    {
        return $query->where('patient_id', $patientId)->orderBy('chart_date', 'desc');
    }

    /**
     * Compute the mean of all buccal and lingual pocket depth values across all teeth.
     */
    public function averagePocketDepth(): float
    {
        $values = [];

        foreach ($this->teeth as $tooth) {
            foreach (($tooth->pocket_depths_buccal ?? []) as $v) {
                if (is_numeric($v)) {
                    $values[] = (int) $v;
                }
            }
            foreach (($tooth->pocket_depths_lingual ?? []) as $v) {
                if (is_numeric($v)) {
                    $values[] = (int) $v;
                }
            }
        }

        if (empty($values)) {
            return 0.0;
        }

        return round(array_sum($values) / count($values), 1);
    }
}
