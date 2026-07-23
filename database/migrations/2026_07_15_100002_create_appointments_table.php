<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // DCMIS final appointments schema (base table + calendar/waiting-room
        // extensions collapsed into a single create).
        Schema::create('appointments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            // Clinical doctors are Users with the Spatie "doctor" role (DCMIS convention).
            // Nullable so walk-in patients can join the waiting room without a doctor.
            $table->foreignId('dentist_id')->nullable()->constrained('users')->nullOnDelete();
            $table->date('appointment_date')->index();
            $table->time('appointment_time');
            $table->string('status')->default('scheduled'); // scheduled | completed | cancelled
            $table->string('room')->nullable();
            $table->integer('duration_minutes')->default(30);
            $table->timestamp('arrived_at')->nullable();
            $table->timestamp('called_at')->nullable();
            $table->timestamp('in_chair_at')->nullable();
            $table->string('check_in_status')->default('scheduled'); // scheduled | arrived | in_chair | done | no_show
            $table->timestamps();

            $table->index('patient_id');
            $table->index('dentist_id');
            $table->index(['appointment_date', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('appointments');
    }
};
