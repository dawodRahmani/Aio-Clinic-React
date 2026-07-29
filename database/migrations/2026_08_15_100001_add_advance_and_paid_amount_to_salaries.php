<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('salaries', function (Blueprint $table) {
            $table->unsignedInteger('advance_deductions')->default(0)->after('deductions');
            $table->unsignedInteger('paid_amount')->default(0)->after('amount');
        });
    }

    public function down(): void
    {
        Schema::table('salaries', function (Blueprint $table) {
            $table->dropColumn(['advance_deductions', 'paid_amount']);
        });
    }
};
