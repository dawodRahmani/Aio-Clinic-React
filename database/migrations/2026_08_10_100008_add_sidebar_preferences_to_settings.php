<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('settings', function (Blueprint $table) {
            // {"order": ["dashboard","patients",...], "hidden": ["visits",...]}
            $table->json('sidebar_preferences')->nullable()->after('weekly_off_days');
        });
    }

    public function down(): void
    {
        Schema::table('settings', function (Blueprint $table) {
            $table->dropColumn('sidebar_preferences');
        });
    }
};
