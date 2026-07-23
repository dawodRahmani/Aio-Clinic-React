<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('dental_chart_teeth', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('dental_chart_id');
            $table->string('tooth_number');
            $table->json('conditions')->nullable();
            $table->string('surface_notes')->nullable();
            $table->timestamps();

            $table->foreign('dental_chart_id')
                ->references('id')->on('dental_charts')
                ->onDelete('cascade');

            $table->unique(['dental_chart_id', 'tooth_number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dental_chart_teeth');
    }
};
