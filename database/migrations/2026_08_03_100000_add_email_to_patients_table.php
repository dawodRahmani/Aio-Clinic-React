<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // New requirement (not in DCMIS): patient email for appointment
        // reminder emails.
        Schema::table('patients', function (Blueprint $table) {
            $table->string('email')->nullable()->after('relative_phone');
        });
    }

    public function down(): void
    {
        Schema::table('patients', function (Blueprint $table) {
            $table->dropColumn('email');
        });
    }
};
