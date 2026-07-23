<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('prescriptions', function (Blueprint $table) {
            $table->id();

            // Nullable to support walk-in (unregistered) patients.
            $table->foreignId('patient_id')->nullable()->constrained('patients')->nullOnDelete();

            // Walk-in patient details (used when patient_id is null)
            $table->string('walk_in_name')->nullable();
            $table->unsignedInteger('walk_in_age')->nullable();
            $table->string('walk_in_sex', 8)->nullable();
            $table->string('walk_in_phone', 32)->nullable();
            $table->string('walk_in_address')->nullable();

            $table->foreignId('doctor_id')->constrained('users');
            $table->date('date');
            $table->text('instructions')->nullable();
            $table->json('vitals')->nullable();
            $table->json('symptoms')->nullable();
            $table->json('lab_findings')->nullable();
            $table->json('diagnoses')->nullable();
            $table->foreignId('template_id')->nullable()
                ->constrained('prescription_templates')->nullOnDelete();
            $table->timestamps();

            $table->index('patient_id');
            $table->index('doctor_id');
            $table->index('date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('prescriptions');
    }
};
