<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ClinicalTerm extends Model
{
    public const CATEGORY_SYMPTOM = 'symptom';

    public const CATEGORY_LAB_FINDING = 'lab_finding';

    public const CATEGORY_DIAGNOSIS = 'diagnosis';

    public const CATEGORIES = [
        self::CATEGORY_SYMPTOM,
        self::CATEGORY_LAB_FINDING,
        self::CATEGORY_DIAGNOSIS,
    ];

    protected $fillable = [
        'category',
        'name',
        'sort_order',
    ];

    protected $casts = [
        'sort_order' => 'integer',
    ];

    public function scopeCategory($query, string $category)
    {
        return $query->where('category', $category);
    }
}
