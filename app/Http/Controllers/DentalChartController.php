<?php

namespace App\Http\Controllers;

use App\Models\DentalChart;
use App\Models\Patient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class DentalChartController extends Controller
{
    /** Allowed tooth conditions (DCMIS PatientDentalChart::CONDITIONS). */
    public const CONDITIONS = [
        'caries',
        'filled',
        'missing',
        'crown',
        'implant',
        'bridge',
        'root_canal',
        'extraction_needed',
        'fracture',
        'mobility',
        'healthy',
    ];

    /** Upsert the conditions / surface notes of a single tooth. */
    public function saveTooth(Request $request, Patient $patient): RedirectResponse
    {
        $data = $request->validate([
            'tooth_number' => 'required|string|max:10',
            'conditions' => 'nullable|array',
            'conditions.*' => 'string|in:'.implode(',', self::CONDITIONS),
            'surface_notes' => 'nullable|string|max:255',
        ]);

        $chart = DentalChart::getOrCreateForPatient($patient->id);
        $chart->update(['last_updated_by' => $request->user()->id]);

        $chart->teeth()->updateOrCreate(
            ['tooth_number' => $data['tooth_number']],
            [
                'conditions' => array_values($data['conditions'] ?? []),
                'surface_notes' => $data['surface_notes'] ?? null,
            ]
        );

        return back();
    }

    /** Save the chart-level free-text notes. */
    public function saveNotes(Request $request, Patient $patient): RedirectResponse
    {
        $data = $request->validate([
            'notes' => 'nullable|string',
        ]);

        $chart = DentalChart::getOrCreateForPatient($patient->id);
        $chart->update([
            'last_updated_by' => $request->user()->id,
            'notes' => $data['notes'] ?? null,
        ]);

        return back();
    }
}
