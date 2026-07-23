<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('perio_chart_teeth', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('perio_chart_id');
            $table->string('tooth_number');
            $table->json('pocket_depths_buccal')->nullable();
            $table->json('pocket_depths_lingual')->nullable();
            $table->json('bleeding_buccal')->nullable();
            $table->json('bleeding_lingual')->nullable();
            $table->json('recession_buccal')->nullable();
            $table->json('recession_lingual')->nullable();
            $table->integer('mobility')->default(0);
            $table->integer('furcation')->default(0);
            $table->timestamps();

            $table->foreign('perio_chart_id')
                ->references('id')->on('perio_charts')
                ->onDelete('cascade');

            $table->unique(['perio_chart_id', 'tooth_number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('perio_chart_teeth');
    }
};
