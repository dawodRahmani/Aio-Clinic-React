<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrthoVisit extends Model
{
    protected $fillable = [
        'ortho_record_id',
        'visit_date',
        // Page-4 procedure grid (MAX / MAND JSON rows)
        'upper',
        'lower',
        'complications',
        'comments',
        'next_visit_date',
        // Legacy columns (kept nullable during transition)
        'upper_wire',
        'lower_wire',
        'teeth_adjusted',
        'next_interval_weeks',
        'doctor_notes',
        'created_by',
    ];

    protected $casts = [
        'visit_date' => 'date',
        'next_visit_date' => 'date',
        'upper' => 'array',
        'lower' => 'array',
    ];

    public function orthoRecord(): BelongsTo
    {
        return $this->belongsTo(OrthoRecord::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
