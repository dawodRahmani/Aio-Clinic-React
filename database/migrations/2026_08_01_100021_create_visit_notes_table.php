<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('visit_notes', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('patient_id');
            $table->unsignedBigInteger('appointment_id')->nullable();
            $table->unsignedBigInteger('doctor_id')->nullable();
            $table->text('chief_complaint')->nullable();
            $table->text('clinical_findings')->nullable();
            $table->text('procedures_performed')->nullable();
            $table->string('anesthesia_type')->nullable();
            $table->string('anesthesia_dose')->nullable();
            $table->string('anesthesia_teeth')->nullable();
            $table->text('patient_instructions')->nullable();
            $table->text('next_visit_plan')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->foreign('patient_id')
                ->references('id')->on('patients')
                ->onDelete('cascade');

            $table->foreign('appointment_id')
                ->references('id')->on('appointments')
                ->onDelete('set null');

            $table->foreign('doctor_id')
                ->references('id')->on('users')
                ->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('visit_notes');
    }
};
