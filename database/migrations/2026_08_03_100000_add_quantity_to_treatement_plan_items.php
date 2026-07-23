<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Unified danfa-style builder: each procedure line-item carries a quantity;
    // final_price = services_price (unit) × quantity.
    public function up(): void
    {
        Schema::table('treatement_plan_items', function (Blueprint $table) {
            $table->unsignedInteger('quantity')->default(1)->after('final_price');
        });
    }

    public function down(): void
    {
        Schema::table('treatement_plan_items', function (Blueprint $table) {
            $table->dropColumn('quantity');
        });
    }
};
