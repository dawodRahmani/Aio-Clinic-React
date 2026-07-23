<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ortho_visits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ortho_record_id')->constrained('ortho_records')->cascadeOnDelete();
            $table->date('visit_date');
            $table->string('upper_wire')->nullable();
            $table->string('lower_wire')->nullable();
            $table->string('teeth_adjusted')->nullable();
            $table->integer('next_interval_weeks')->nullable();
            $table->text('doctor_notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ortho_visits');
    }
};
