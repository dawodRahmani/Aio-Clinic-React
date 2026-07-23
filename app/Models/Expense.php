<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * DCMIS expense: title/amount/type(slug)/expense_date with an
 * approval workflow (pending → approved/rejected).
 */
class Expense extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'title',
        'description',
        'amount',
        'type',
        'expense_date',
        'reference_number',
        'payment_method',
        'receipt_path',
        'status',
        'created_by',
        'approved_by',
        'approved_at',
        // Legacy AIO columns kept in sync for backward compatibility.
        'expense_category_id',
        'date',
        'notes',
    ];

    protected $casts = [
        'expense_date' => 'date',
        'date' => 'date',
        'approved_at' => 'datetime',
        'amount' => 'decimal:2',
    ];

    // Constants for expense types
    const TYPE_GENERAL = 'general';

    const TYPE_CLINIC_PURCHASE = 'clinic_purchase';

    const TYPE_STAFF = 'staff';

    // Constants for status
    const STATUS_PENDING = 'pending';

    const STATUS_APPROVED = 'approved';

    const STATUS_REJECTED = 'rejected';

    // Relationships
    public function category(): BelongsTo
    {
        return $this->belongsTo(ExpenseCategory::class, 'type', 'slug');
    }

    /** Legacy FK relation (expense_category_id) kept for backwards compatibility. */
    public function expenseCategory(): BelongsTo
    {
        return $this->belongsTo(ExpenseCategory::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    // Scopes
    public function scopePending($query)
    {
        return $query->where('status', self::STATUS_PENDING);
    }

    public function scopeApproved($query)
    {
        return $query->where('status', self::STATUS_APPROVED);
    }

    public function scopeRejected($query)
    {
        return $query->where('status', self::STATUS_REJECTED);
    }

    public function scopeByType($query, $type)
    {
        return $query->where('type', $type);
    }
}
