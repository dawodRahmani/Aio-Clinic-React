<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

// Class/table name keeps the "Treatement" misspelling; FK column is the
// correctly spelled "treatment_plan_id" — both match DCMIS exactly.
class Treatement_plan_item extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'treatment_plan_id',
        'tooth_number',
        'service_id',
        'services_price',
        'discount_percentage',
        'discount_amount',
        'final_price',
        'quantity',
        'quadrant',
        'note',
        'is_general_service',
    ];

    public function treatmentPlan(): BelongsTo
    {
        return $this->belongsTo(Treatement_plan::class, 'treatment_plan_id');
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }
}
