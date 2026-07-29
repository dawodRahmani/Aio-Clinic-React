<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EmployeeAdvance extends Model
{
    protected $fillable = [
        'employee_id', 'amount', 'repaid_amount', 'advance_date', 'reason',
        'status', 'deducted_in_month', 'salary_id',
        'created_by', 'notes',
    ];

    protected $casts = [
        'advance_date' => 'date',
    ];

    /** Amount of this advance still owed (not yet recovered via payroll). */
    public function remaining(): int
    {
        return max(0, (int) $this->amount - (int) $this->repaid_amount);
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function salary(): BelongsTo
    {
        return $this->belongsTo(Salary::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
