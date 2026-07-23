<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('prescription_templates', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->string('label');
            $table->boolean('is_default')->default(false);
            $table->string('paper_size', 16)->default('A4'); // A4 | A5

            // Layout toggles
            $table->boolean('show_default_header')->default(true);
            $table->boolean('show_default_footer')->default(true);

            // Custom header / footer image (replaces the default block when set + corresponding toggle off)
            $table->string('header_image_path')->nullable();
            $table->string('footer_image_path')->nullable();

            // Logo placement when using the default header
            $table->string('logo_position', 8)->default('both'); // left|right|both|none

            $table->string('header_text')->nullable();

            // Per-template overrides for clinic info (when null, fall back to settings)
            $table->string('clinic_name')->nullable();
            $table->string('doctor_name')->nullable();
            $table->json('specialty_lines')->nullable();
            $table->json('phones')->nullable();
            $table->string('address')->nullable();
            $table->string('footer_note')->nullable();

            $table->string('accent_color', 32)->default('#1a2e24');
            $table->string('accent_light', 32)->default('#c8ddd4');
            $table->string('logo_path')->nullable();
            $table->string('sehat_logo_path')->nullable();
            $table->string('signature_label')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('prescription_templates');
    }
};
