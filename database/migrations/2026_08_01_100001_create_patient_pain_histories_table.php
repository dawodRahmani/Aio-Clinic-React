<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // One pain-history record per patient.
        Schema::create('patient_pain_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->unique()->constrained('patients')->cascadeOnDelete();
            $table->boolean('has_pain')->default(false);
            $table->string('onset')->nullable();
            $table->string('duration')->nullable();
            $table->string('nature')->nullable();
            $table->string('character')->nullable();
            $table->string('aggravating')->nullable();
            $table->string('relieving')->nullable();
            $table->text('remarks')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('patient_pain_histories');
    }
};
