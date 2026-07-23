<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Services are either "specific" (applied to a single tooth) or "general"
    // (whole-mouth / not tied to a tooth). Existing dental services were used
    // per-tooth in the treatment matrix, so they default to "specific".
    public function up(): void
    {
        Schema::table('services', function (Blueprint $table) {
            $table->string('scope', 20)->default('specific')->after('name');
        });
    }

    public function down(): void
    {
        Schema::table('services', function (Blueprint $table) {
            $table->dropColumn('scope');
        });
    }
};
