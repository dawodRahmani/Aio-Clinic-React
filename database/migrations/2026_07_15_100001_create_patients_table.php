<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('patients', function (Blueprint $table) {
            $table->id();
            $table->string('full_name')->index();
            $table->string('surname')->nullable()->index();
            $table->string('father_name')->nullable();
            $table->string('photo')->nullable();
            $table->integer('age')->nullable();
            $table->string('sex'); // M | F (string for SQLite compatibility)
            $table->string('marital_status')->nullable(); // single | married | divorced | widowed | unknown
            $table->string('phone', 20)->nullable();
            $table->string('occupation')->nullable();
            $table->string('relative_phone', 20)->nullable();
            $table->string('blood_type')->nullable(); // A+ A- B+ B- AB+ AB- O+ O- Unknown
            $table->string('address')->nullable();
            $table->date('reg_date')->nullable();
            $table->foreignId('assigned_doctor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->string('patient_code', 50)->unique();
            $table->string('patient_number', 50)->nullable()->unique();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('patients');
    }
};
