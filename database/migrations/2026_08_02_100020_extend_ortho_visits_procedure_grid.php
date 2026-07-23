<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Extends ortho_visits into the VIVAN page-4 per-visit procedure grid.
 * Each visit gets a MAX (upper) and MAND (lower) JSON row of procedure fields
 * (bracket, wire, e-chain, o-ring, ligature, band, coil springs, bite plane,
 * retainer fix/removable) plus complications, comments and a concrete next-visit
 * date. Legacy wire/teeth columns are backfilled into the new JSON, then left in
 * place (nullable) until a later cleanup migration once verified in production.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ortho_visits', function (Blueprint $table) {
            $table->json('upper')->nullable()->after('visit_date');
            $table->json('lower')->nullable()->after('upper');
            $table->text('complications')->nullable()->after('lower');
            $table->text('comments')->nullable()->after('complications');
            $table->date('next_visit_date')->nullable()->after('comments');
        });

        // Backfill legacy rows so nothing disappears from history.
        DB::table('ortho_visits')->orderBy('id')->each(function ($visit) {
            $upper = $visit->upper_wire ? ['wire' => $visit->upper_wire] : [];
            $lower = $visit->lower_wire ? ['wire' => $visit->lower_wire] : [];

            $comments = trim(implode(' ', array_filter([
                $visit->doctor_notes,
                $visit->teeth_adjusted ? 'Teeth adjusted: '.$visit->teeth_adjusted : null,
            ])));

            DB::table('ortho_visits')->where('id', $visit->id)->update([
                'upper' => $upper ? json_encode($upper) : null,
                'lower' => $lower ? json_encode($lower) : null,
                'comments' => $comments !== '' ? $comments : null,
            ]);
        });
    }

    public function down(): void
    {
        Schema::table('ortho_visits', function (Blueprint $table) {
            $table->dropColumn(['upper', 'lower', 'complications', 'comments', 'next_visit_date']);
        });
    }
};
