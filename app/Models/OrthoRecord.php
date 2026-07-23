<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class OrthoRecord extends Model
{
    protected $fillable = [
        'patient_id',
        'doctor_id',
        'file_no',
        'bracket_type', // Metal, Ceramic, Lingual, Invisalign
        'start_date',
        'estimated_end_date',
        'total_fee',
        'paid_amount',
        'status', // active, completed, discontinued
        'notes',
        // Case report — page 1 history
        'chief_complaint',
        'medical_history',
        'dental_history',
        // Case report — exam sections (JSON)
        'extraoral',
        'intraoral',
        'malocclusion',
        'dentition',
        'diagnostic_aids',
        // Case report — page 3 diagnosis narrative
        'diagnosis',
        'treatment_objective',
        'treatment_plan',
        // Consent + drawn-signature proof of acceptance
        'consented',
        'consent_date',
        'patient_signature',
        'doctor_signature',
    ];

    protected $casts = [
        'start_date' => 'date',
        'estimated_end_date' => 'date',
        'total_fee' => 'decimal:2',
        'paid_amount' => 'decimal:2',
        'extraoral' => 'array',
        'intraoral' => 'array',
        'malocclusion' => 'array',
        'dentition' => 'array',
        'diagnostic_aids' => 'array',
        'consented' => 'boolean',
        'consent_date' => 'date',
    ];

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'doctor_id');
    }

    public function visits(): HasMany
    {
        return $this->hasMany(OrthoVisit::class);
    }

    /**
     * Amount still owed by the patient.
     */
    public function getRemainingAmountAttribute(): float
    {
        return max((float) $this->total_fee - (float) $this->paid_amount, 0);
    }

    /**
     * Percentage of the treatment duration that has elapsed (0–100).
     * Returns null when dates are unavailable.
     */
    public function getProgressPercentageAttribute(): ?int
    {
        if (! $this->start_date || ! $this->estimated_end_date) {
            return null;
        }

        $totalDays = $this->start_date->diffInDays($this->estimated_end_date);
        $elapsedDays = $this->start_date->diffInDays(now(), false);

        if ($totalDays <= 0) {
            return 100;
        }

        return (int) min(max(round(($elapsedDays / $totalDays) * 100), 0), 100);
    }
}
