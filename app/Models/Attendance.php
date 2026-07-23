<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Exception-based attendance record. Employees are present by default —
 * a row only exists for days that deviate (currently just 'absent').
 */
class Attendance extends Model
{
    protected $fillable = [
        'employee_id', 'date', 'status', 'notes', 'created_by',
    ];

    protected $casts = [
        'date' => 'date',
    ];

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
