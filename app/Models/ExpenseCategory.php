<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Lang;

class ExpenseCategory extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'translation_key',
        'is_active',
        'sort_order',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'sort_order' => 'integer',
    ];

    // Scopes
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order')->orderBy('name');
    }

    // Relationships (expenses reference the category by its slug in expenses.type)
    public function expenses(): HasMany
    {
        return $this->hasMany(Expense::class, 'type', 'slug');
    }

    /**
     * Human label: use the translation key for the built-in categories so they
     * stay localized, otherwise fall back to the user-entered name.
     */
    public function getLabelAttribute(): string
    {
        if ($this->translation_key && Lang::has($this->translation_key)) {
            return __($this->translation_key);
        }

        return $this->name;
    }
}
