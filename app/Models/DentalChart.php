<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DentalChart extends Model
{
    protected $fillable = [
        'patient_id',
        'last_updated_by',
        'notes',
    ];

    public function teeth(): HasMany
    {
        return $this->hasMany(DentalChartTooth::class);
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function updatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'last_updated_by');
    }

    /**
     * Get the existing chart for a patient, or create a blank one.
     */
    public static function getOrCreateForPatient(int $patientId): static
    {
        return static::firstOrCreate(
            ['patient_id' => $patientId],
            ['notes' => null, 'last_updated_by' => null]
        );
    }
}
