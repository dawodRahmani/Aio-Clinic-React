<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PatientConsent extends Model
{
    protected $fillable = [
        'patient_id',
        'treatment_plan_id',
        'consent_template_id',
        'patient_name_signed',
        'signed_at',
        'witnessed_by',
        'notes',
        'created_by',
    ];

    protected $casts = [
        'signed_at' => 'datetime',
    ];

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function consentTemplate(): BelongsTo
    {
        return $this->belongsTo(ConsentTemplate::class);
    }

    public function treatmentPlan(): BelongsTo
    {
        return $this->belongsTo(Treatement_plan::class, 'treatment_plan_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function isSigned(): bool
    {
        return $this->signed_at !== null;
    }
}
