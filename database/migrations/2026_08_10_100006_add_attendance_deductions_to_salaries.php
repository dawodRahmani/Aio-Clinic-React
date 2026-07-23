<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('salaries', function (Blueprint $table) {
            // Auto-computed from unpaid leaves and unexcused absences for the
            // salary month; folded into `amount` alongside the manual `deductions`.
            $table->unsignedInteger('leave_deductions')->default(0)->after('deductions');
            $table->unsignedInteger('absence_deductions')->default(0)->after('leave_deductions');
        });
    }

    public function down(): void
    {
        Schema::table('salaries', function (Blueprint $table) {
            $table->dropColumn(['leave_deductions', 'absence_deductions']);
        });
    }
};
