<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Storage;

class Patient extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'full_name',
        'surname',
        'father_name',
        'photo',
        'age',
        'sex',
        'marital_status',
        'occupation',
        'phone',
        'relative_phone',
        'email',
        'blood_type',
        'address',
        'reg_date',
        'assigned_doctor_id',
        'notes',
        'patient_code',
        'patient_number',
    ];

    protected $casts = [
        'reg_date' => 'date',
    ];

    protected $appends = ['photo_url'];

    /** Generate a unique patient code (DCMIS format). */
    public function generatePatientCode(): string
    {
        return 'P'.uniqid();
    }

    /** Suggest the next sequential patient number so doctors can keep their own numbering. */
    public static function nextPatientNumber(): string
    {
        $max = 0;
        foreach (static::whereNotNull('patient_number')->pluck('patient_number') as $number) {
            if (is_numeric($number)) {
                $max = max($max, (int) $number);
            }
        }

        if ($max === 0) {
            $max = static::count();
        }

        return (string) ($max + 1);
    }

    public function getPhotoUrlAttribute(): ?string
    {
        return $this->photo ? Storage::url($this->photo) : null;
    }

    public function assignedDoctor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_doctor_id');
    }

    public function conditions(): HasMany
    {
        return $this->hasMany(PatientCondition::class);
    }

    public function medicalConditions(): HasMany
    {
        return $this->hasMany(PatientCondition::class)->where('type', 'medical_history');
    }

    public function treatmentItems(): HasMany
    {
        return $this->hasMany(PatientCondition::class)->where('type', 'treatment');
    }

    public function habits(): HasMany
    {
        return $this->hasMany(PatientCondition::class)->where('type', 'habit');
    }

    public function painHistory(): HasOne
    {
        return $this->hasOne(PatientPainHistory::class);
    }

    public function medicalHistories(): HasMany
    {
        return $this->hasMany(MedicalHistory::class);
    }

    public function patientFiles(): HasMany
    {
        return $this->hasMany(PatientFile::class);
    }

    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }

    public function visits(): HasMany
    {
        return $this->hasMany(Visit::class);
    }

    public function followUps(): HasMany
    {
        return $this->hasMany(FollowUp::class);
    }

    public function visitNotes(): HasMany
    {
        return $this->hasMany(VisitNote::class);
    }

    public function treatmentPlans(): HasMany
    {
        return $this->hasMany(Treatement_plan::class);
    }

    /** Payments belonging to this patient's treatment plans. */
    public function payments(): HasManyThrough
    {
        return $this->hasManyThrough(
            Payment::class,
            Treatement_plan::class,
            'patient_id',        // FK on treatement_plans
            'treatment_plan_id'  // FK on payments
        );
    }

    public function prescriptions(): HasMany
    {
        return $this->hasMany(Prescription::class);
    }

    public function dentalChart(): HasOne
    {
        return $this->hasOne(DentalChart::class);
    }

    public function perioCharts(): HasMany
    {
        return $this->hasMany(PerioChart::class);
    }

    public function orthoRecords(): HasMany
    {
        return $this->hasMany(OrthoRecord::class);
    }

    public function labOrders(): HasMany
    {
        return $this->hasMany(LabOrder::class);
    }

    public function patientConsents(): HasMany
    {
        return $this->hasMany(PatientConsent::class);
    }
}
