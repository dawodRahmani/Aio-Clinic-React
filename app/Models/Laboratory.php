<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Laboratory extends Model
{
    protected $fillable = [
        'name',
        'contact_person',
        'email',
        'phone',
        'address',
        'payment_terms',
        'discount_percentage',
        'is_active',
        'notes',
    ];

    public function services(): HasMany
    {
        return $this->hasMany(LabService::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(LabOrder::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(LabPayment::class);
    }
}
