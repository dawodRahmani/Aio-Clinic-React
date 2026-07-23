<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PerioChartTooth extends Model
{
    protected $fillable = [
        'perio_chart_id',
        'tooth_number',
        'pocket_depths_buccal',
        'pocket_depths_lingual',
        'bleeding_buccal',
        'bleeding_lingual',
        'recession_buccal',
        'recession_lingual',
        'mobility',
        'furcation',
    ];

    protected $casts = [
        'pocket_depths_buccal' => 'array',
        'pocket_depths_lingual' => 'array',
        'bleeding_buccal' => 'array',
        'bleeding_lingual' => 'array',
        'recession_buccal' => 'array',
        'recession_lingual' => 'array',
        'mobility' => 'integer',
        'furcation' => 'integer',
    ];

    public function perioChart(): BelongsTo
    {
        return $this->belongsTo(PerioChart::class);
    }

    /**
     * Return the maximum pocket depth across all 6 measurement points (3 buccal + 3 lingual).
     */
    public function maxPocketDepth(): int
    {
        $all = array_merge(
            array_filter((array) ($this->pocket_depths_buccal ?? []), 'is_numeric'),
            array_filter((array) ($this->pocket_depths_lingual ?? []), 'is_numeric'),
        );

        return empty($all) ? 0 : (int) max($all);
    }
}
