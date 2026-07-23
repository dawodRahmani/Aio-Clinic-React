<?php

namespace App\Http\Controllers;

use App\Models\Patient;
use App\Models\PerioChart;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class PerioChartController extends Controller
{
    public function storeChart(Request $request, Patient $patient): RedirectResponse
    {
        $data = $request->validate([
            'chart_date' => 'required|date',
            'doctor_id' => 'nullable|exists:users,id',
            'notes' => 'nullable|string|max:2000',
        ]);

        $patient->perioCharts()->create([
            'doctor_id' => $data['doctor_id'] ?? null,
            'chart_date' => $data['chart_date'],
            'notes' => ($data['notes'] ?? null) ?: null,
        ]);

        return back();
    }

    /** Full teeth data of one chart, loaded on demand by the perio tab. */
    public function show(Patient $patient, PerioChart $perioChart): JsonResponse
    {
        $perioChart->load('teeth');

        $teeth = [];
        foreach ($perioChart->teeth as $tooth) {
            $teeth[(string) $tooth->tooth_number] = [
                'pocket_depths_buccal' => array_map('intval', $tooth->pocket_depths_buccal ?? [0, 0, 0]),
                'pocket_depths_lingual' => array_map('intval', $tooth->pocket_depths_lingual ?? [0, 0, 0]),
                'bleeding_buccal' => array_map('boolval', $tooth->bleeding_buccal ?? [false, false, false]),
                'bleeding_lingual' => array_map('boolval', $tooth->bleeding_lingual ?? [false, false, false]),
                'recession_buccal' => array_map('intval', $tooth->recession_buccal ?? [0, 0, 0]),
                'recession_lingual' => array_map('intval', $tooth->recession_lingual ?? [0, 0, 0]),
                'mobility' => (int) $tooth->mobility,
                'furcation' => (int) $tooth->furcation,
            ];
        }

        return response()->json([
            'id' => $perioChart->id,
            'chart_date' => $perioChart->chart_date?->toDateString(),
            'notes' => $perioChart->notes,
            'teeth' => (object) $teeth,
        ]);
    }

    /** Upsert the 6-point measurements of a single tooth. */
    public function saveTooth(Request $request, PerioChart $perioChart): RedirectResponse
    {
        $data = $request->validate([
            'tooth_number' => 'required|string|max:10',
            'pocket_depths_buccal' => 'nullable|array',
            'pocket_depths_lingual' => 'nullable|array',
            'bleeding_buccal' => 'nullable|array',
            'bleeding_lingual' => 'nullable|array',
            'recession_buccal' => 'nullable|array',
            'recession_lingual' => 'nullable|array',
            'mobility' => 'nullable|integer',
            'furcation' => 'nullable|integer',
        ]);

        // Sanitise exactly like DCMIS: 3-slot int arrays for depths/recession,
        // 3-slot bool arrays for bleeding, mobility/furcation clamped 0-3.
        $ints = fn ($arr) => array_map('intval', array_slice((array) $arr, 0, 3) + [0, 0, 0]);
        $bools = fn ($arr) => array_map('boolval', array_slice((array) $arr, 0, 3) + [false, false, false]);

        $perioChart->teeth()->updateOrCreate(
            ['tooth_number' => $data['tooth_number']],
            [
                'pocket_depths_buccal' => $ints($data['pocket_depths_buccal'] ?? []),
                'pocket_depths_lingual' => $ints($data['pocket_depths_lingual'] ?? []),
                'bleeding_buccal' => $bools($data['bleeding_buccal'] ?? []),
                'bleeding_lingual' => $bools($data['bleeding_lingual'] ?? []),
                'recession_buccal' => $ints($data['recession_buccal'] ?? []),
                'recession_lingual' => $ints($data['recession_lingual'] ?? []),
                'mobility' => max(0, min(3, (int) ($data['mobility'] ?? 0))),
                'furcation' => max(0, min(3, (int) ($data['furcation'] ?? 0))),
            ]
        );

        return back();
    }

    public function destroyChart(PerioChart $perioChart): RedirectResponse
    {
        $perioChart->delete();

        return back();
    }
}
