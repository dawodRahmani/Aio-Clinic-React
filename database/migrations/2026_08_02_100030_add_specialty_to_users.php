<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Adds a clinical specialty to doctor users so the patient profile can route
 * each doctor into the right default workflow (orthodontists → the ortho case
 * report). Nullable: existing doctors fall back to "general" behavior.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // general, orthodontist, periodontist, endodontist, oral_surgeon, other
            $table->string('specialty')->nullable()->after('phone');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('specialty');
        });
    }
};
