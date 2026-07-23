<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('patient_consents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained('patients')->cascadeOnDelete();
            // FK column is "treatment_plan_id" (correct spelling) pointing at the
            // misspelled "treatement_plans" table — matches DCMIS exactly.
            $table->foreignId('treatment_plan_id')->nullable()->constrained('treatement_plans')->nullOnDelete();
            $table->foreignId('consent_template_id')->nullable()->constrained('consent_templates')->nullOnDelete();
            $table->string('patient_name_signed')->nullable();
            $table->timestamp('signed_at')->nullable();
            $table->string('witnessed_by')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('patient_consents');
    }
};
