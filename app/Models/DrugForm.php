<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DrugForm extends Model
{
    protected $fillable = [
        'name',
        'name_dari',
        'sort_order',
    ];

    protected $casts = [
        'sort_order' => 'integer',
    ];
}
