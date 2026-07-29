<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Salary extends Model
{
    protected $fillable = [
        'employee_id', 'month', 'base_amount', 'bonuses', 'deductions',
        'advance_deductions', 'leave_deductions', 'absence_deductions',
        'amount', 'paid_amount', 'status', 'payment_date', 'notes',
    ];

    protected $casts = [
        'payment_date' => 'date',
    ];

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function advances(): HasMany
    {
        return $this->hasMany(EmployeeAdvance::class);
    }
}
