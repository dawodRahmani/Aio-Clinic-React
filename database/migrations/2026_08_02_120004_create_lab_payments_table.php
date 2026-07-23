<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lab_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('laboratory_id')->constrained();
            $table->foreignId('lab_order_id')->constrained('lab_orders');
            $table->date('payment_date');
            $table->decimal('amount', 10, 2);
            $table->string('payment_method')->nullable();
            $table->string('reference_number')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->constrained('users');
            $table->timestamps();

            $table->index('lab_order_id');
            $table->index('laboratory_id');
            $table->index('created_by');
            $table->index('payment_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lab_payments');
    }
};
