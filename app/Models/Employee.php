<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class Employee extends Model
{
    protected $fillable = [
        'name', 'father_name', 'role', 'phone', 'photo_path', 'hire_date',
        'is_active', 'base_salary', 'shift_id',
    ];

    protected $casts = [
        'hire_date' => 'date',
        'is_active' => 'boolean',
    ];

    public function salaries(): HasMany
    {
        return $this->hasMany(Salary::class);
    }

    public function advances(): HasMany
    {
        return $this->hasMany(EmployeeAdvance::class);
    }

    /** Sum still owed across outstanding advances (amount − repaid_amount). */
    public function outstandingAdvanceTotal(): int
    {
        return (int) $this->advances()
            ->where('status', 'outstanding')
            ->selectRaw('COALESCE(SUM(amount - repaid_amount), 0) as total')
            ->value('total');
    }

    public function shift(): BelongsTo
    {
        return $this->belongsTo(Shift::class);
    }

    public function leaves(): HasMany
    {
        return $this->hasMany(EmployeeLeave::class);
    }

    public function attendances(): HasMany
    {
        return $this->hasMany(Attendance::class);
    }

    /** Public URL for the employee photo, or null when none is set. */
    protected function photoUrl(): Attribute
    {
        return Attribute::get(fn () => $this->photo_path
            ? Storage::disk('public')->url($this->photo_path)
            : null);
    }
}
