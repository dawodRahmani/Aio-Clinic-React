<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('clinical_terms', function (Blueprint $table) {
            $table->id();
            $table->string('category'); // symptom | lab_finding | diagnosis
            $table->string('name');
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->unique(['category', 'name']);
            $table->index('category');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('clinical_terms');
    }
};
