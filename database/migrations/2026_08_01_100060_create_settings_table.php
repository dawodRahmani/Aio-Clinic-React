<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // DCMIS singleton clinic-settings table (base table + prescription-branding
        // extension collapsed into a single create, preserving the final column order).
        Schema::create('settings', function (Blueprint $table) {
            $table->id();
            $table->string('clinic_name')->nullable();
            $table->string('header_text')->nullable();         // هوالشافی
            $table->string('clinic_name_dari')->nullable();    // big bold dari clinic name
            $table->string('doctor_name_dari')->nullable();
            $table->json('specialty_lines')->nullable();       // list of subtitle lines
            $table->string('logo_path')->nullable();
            $table->string('sehat_logo_path')->nullable();
            $table->string('clinic_address')->nullable();
            $table->string('phone_number')->nullable();
            $table->json('phones')->nullable();                // [{number,type}] type=phone|whatsapp|both
            $table->string('email')->nullable();
            $table->string('footer_note')->nullable();         // small line under contacts
            $table->string('calendar_type')->default('shamsi');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('settings');
    }
};
