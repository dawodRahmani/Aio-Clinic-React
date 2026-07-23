<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ConsentTemplate extends Model
{
    protected $fillable = [
        'name',
        'procedure_type',
        'content',
        'is_active',
        'created_by',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function patientConsents(): HasMany
    {
        return $this->hasMany(PatientConsent::class);
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}
