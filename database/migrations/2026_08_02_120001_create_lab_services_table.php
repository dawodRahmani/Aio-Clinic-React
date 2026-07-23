<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lab_services', function (Blueprint $table) {
            $table->id();
            $table->foreignId('laboratory_id')->constrained()->cascadeOnDelete();
            $table->string('service_name');
            $table->string('service_code')->nullable();
            $table->text('description')->nullable();
            $table->decimal('unit_price', 10, 2)->default(0);
            $table->integer('estimated_days')->default(7);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index('laboratory_id');
            $table->index('is_active');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lab_services');
    }
};
