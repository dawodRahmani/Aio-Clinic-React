<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Prescription extends Model
{
    protected $fillable = [
        'patient_id',
        'doctor_id',
        'date',
        'instructions',
        'vitals',
        'symptoms',
        'lab_findings',
        'diagnoses',
        'template_id',
        'walk_in_name',
        'walk_in_age',
        'walk_in_sex',
        'walk_in_phone',
        'walk_in_address',
    ];

    protected $casts = [
        'date' => 'date',
        'vitals' => 'array',
        'symptoms' => 'array',
        'lab_findings' => 'array',
        'diagnoses' => 'array',
    ];

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'doctor_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(PrescriptionItem::class);
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(PrescriptionTemplate::class, 'template_id');
    }

    public function getPrescriptionNumberAttribute(): string
    {
        return 'RX-'.str_pad($this->id, 6, '0', STR_PAD_LEFT);
    }

    public function isWalkIn(): bool
    {
        return $this->patient_id === null;
    }

    /**
     * Unified accessor used by print templates — returns name/age/sex/phone/code
     * regardless of whether the prescription is for a saved patient or walk-in.
     */
    public function getPersonAttribute(): object
    {
        if ($this->patient) {
            return (object) [
                'name' => trim(($this->patient->full_name ?? '').' '.($this->patient->surname ?? '')),
                'age' => $this->patient->age,
                'sex' => $this->patient->sex,
                'phone' => $this->patient->phone,
                'address' => $this->patient->address,
                'code' => $this->patient->patient_code,
                'is_walk_in' => false,
            ];
        }

        return (object) [
            'name' => (string) $this->walk_in_name,
            'age' => $this->walk_in_age,
            'sex' => $this->walk_in_sex,
            'phone' => $this->walk_in_phone,
            'address' => $this->walk_in_address,
            'code' => null,
            'is_walk_in' => true,
        ];
    }
}
