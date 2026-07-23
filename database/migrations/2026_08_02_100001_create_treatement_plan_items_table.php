<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // NOTE: table name keeps the "treatement" misspelling, while the FK column
        // is spelled correctly ("treatment_plan_id") — this matches DCMIS exactly.
        Schema::create('treatement_plan_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('treatment_plan_id')->constrained('treatement_plans');
            $table->string('tooth_number')->nullable();
            $table->foreignId('service_id')->constrained('services');
            $table->decimal('services_price'); // maybe the servies price change over time and a record should be remain
            $table->decimal('discount_percentage', 5, 2)->default(0);
            $table->decimal('discount_amount', 10, 2)->default(0);
            $table->decimal('final_price', 10, 2)->default(0);
            $table->string('quadrant')->nullable();
            $table->text('note')->nullable();
            $table->boolean('is_general_service')->default(false);
            $table->timestamps();
            $table->softDeletes();

            $table->index('treatment_plan_id');
            $table->index('service_id');
            $table->index('deleted_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('treatement_plan_items');
    }
};
