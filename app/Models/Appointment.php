<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Appointment extends Model
{
    protected $fillable = [
        'patient_id',
        'dentist_id',
        'appointment_date',
        'appointment_time',
        'status',           // scheduled | completed | cancelled
        'room',
        'duration_minutes',
        'check_in_status',  // scheduled | arrived | in_chair | done | no_show
        'arrived_at',
        'called_at',
        'in_chair_at',
    ];

    protected $casts = [
        'appointment_date' => 'date',
        'appointment_time' => 'datetime',
        'arrived_at' => 'datetime',
        'called_at' => 'datetime',
        'in_chair_at' => 'datetime',
    ];

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    // Clinical doctors are Users with the Spatie "doctor" role (DCMIS convention).
    public function dentist(): BelongsTo
    {
        return $this->belongsTo(User::class, 'dentist_id');
    }

    // Alias kept so existing code (e.g. Dashboard) can keep reading doctor?->name.
    public function doctor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'dentist_id');
    }

    public function visit(): HasOne
    {
        return $this->hasOne(Visit::class);
    }
}
