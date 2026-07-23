<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('dental_charts', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('patient_id');
            $table->unsignedBigInteger('last_updated_by')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->foreign('patient_id')
                ->references('id')->on('patients')
                ->onDelete('cascade');

            $table->foreign('last_updated_by')
                ->references('id')->on('users')
                ->onDelete('set null');

            // One chart per patient (DCMIS added this unique in a follow-up migration).
            $table->unique('patient_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dental_charts');
    }
};
