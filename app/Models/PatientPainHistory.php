<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PatientPainHistory extends Model
{
    protected $fillable = [
        'patient_id',
        'has_pain',
        'onset',
        'duration',
        'nature',
        'character',
        'aggravating',
        'relieving',
        'remarks',
    ];

    protected $casts = [
        'has_pain' => 'boolean',
    ];

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }
}
