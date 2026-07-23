<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Progress notes: a treatment plan can span several visits/days, so the
    // doctor logs a timestamped note each time. Table name keeps the
    // "treatement" misspelling to match the rest of the treatment schema.
    public function up(): void
    {
        Schema::create('treatement_plan_notes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('treatment_plan_id')->constrained('treatement_plans')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('note');
            $table->timestamps();
            $table->softDeletes();

            $table->index('treatment_plan_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('treatement_plan_notes');
    }
};
