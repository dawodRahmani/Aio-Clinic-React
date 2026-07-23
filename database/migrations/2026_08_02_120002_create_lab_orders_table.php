<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lab_orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_number')->unique();
            $table->foreignId('patient_id')->constrained();
            $table->foreignId('laboratory_id')->constrained();
            $table->date('order_date');
            $table->date('due_date')->nullable();
            $table->date('delivery_date')->nullable();
            $table->string('status')->default('pending'); // pending | sent_for_confirmation | in_progress | completed | delivered
            $table->string('priority')->nullable();
            $table->text('special_instructions')->nullable();
            $table->decimal('subtotal', 10, 2)->default(0);
            $table->decimal('tax_amount', 10, 2)->default(0);
            $table->decimal('discount_amount', 10, 2)->default(0);
            $table->decimal('total_amount', 10, 2)->default(0);
            $table->decimal('paid_amount', 10, 2)->default(0);
            $table->decimal('balance_due', 10, 2)->default(0);
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->constrained('users');
            $table->timestamps();

            $table->index('patient_id');
            $table->index('laboratory_id');
            $table->index('created_by');
            $table->index('status');
            $table->index('order_date');
            $table->index('due_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lab_orders');
    }
};
