<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

// Class/table name keeps the "Treatement" misspelling intentionally (ported from DCMIS).
class Treatement_plan extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'start_date',
        'end_date',
        'doctor_id',
        'patient_id',
        'status',
        'description',
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
    ];

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'doctor_id');
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class, 'patient_id');
    }

    public function treatement_plan_items(): HasMany
    {
        return $this->hasMany(Treatement_plan_item::class, 'treatment_plan_id');
    }

    public function payment(): HasOne
    {
        return $this->hasOne(Payment::class, 'treatment_plan_id');
    }

    public function notes(): HasMany
    {
        return $this->hasMany(Treatement_plan_note::class, 'treatment_plan_id');
    }

    public function getTotalAmountAttribute()
    {
        return $this->treatement_plan_items->sum('services_price');
    }
}
