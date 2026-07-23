<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

// Timestamped progress note on a treatment plan (one per visit/day).
// Table/class keeps the "treatement" misspelling; FK is the correctly
// spelled "treatment_plan_id" — matching the rest of the treatment schema.
class Treatement_plan_note extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'treatment_plan_id',
        'user_id',
        'note',
    ];

    public function treatmentPlan(): BelongsTo
    {
        return $this->belongsTo(Treatement_plan::class, 'treatment_plan_id');
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
