<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Extends ortho_records into a full VIVAN-style Orthodontic Case Report.
 * The financial/status columns from the original table are kept; this adds the
 * clinical exam (stored as grouped JSON to stay SQLite-friendly), the diagnosis
 * narrative, and the consent + drawn-signature proof of acceptance.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ortho_records', function (Blueprint $table) {
            // Page 1 — header + history
            $table->string('file_no')->nullable()->after('doctor_id');
            $table->text('chief_complaint')->nullable()->after('notes');
            $table->text('medical_history')->nullable()->after('chief_complaint');
            $table->text('dental_history')->nullable()->after('medical_history');

            // Exam sections (keyed JSON — see ortho constants for allowed values)
            $table->json('extraoral')->nullable()->after('dental_history');
            $table->json('intraoral')->nullable()->after('extraoral');
            $table->json('malocclusion')->nullable()->after('intraoral');
            $table->json('dentition')->nullable()->after('malocclusion');
            $table->json('diagnostic_aids')->nullable()->after('dentition');

            // Page 3 — diagnosis narrative
            $table->text('diagnosis')->nullable()->after('diagnostic_aids');
            $table->text('treatment_objective')->nullable()->after('diagnosis');
            $table->text('treatment_plan')->nullable()->after('treatment_objective');

            // Consent + proof of acceptance (drawn signatures, base64 PNG data URLs)
            $table->boolean('consented')->default(false)->after('treatment_plan');
            $table->date('consent_date')->nullable()->after('consented');
            $table->longText('patient_signature')->nullable()->after('consent_date');
            $table->longText('doctor_signature')->nullable()->after('patient_signature');
        });
    }

    public function down(): void
    {
        Schema::table('ortho_records', function (Blueprint $table) {
            $table->dropColumn([
                'file_no',
                'chief_complaint',
                'medical_history',
                'dental_history',
                'extraoral',
                'intraoral',
                'malocclusion',
                'dentition',
                'diagnostic_aids',
                'diagnosis',
                'treatment_objective',
                'treatment_plan',
                'consented',
                'consent_date',
                'patient_signature',
                'doctor_signature',
            ]);
        });
    }
};
