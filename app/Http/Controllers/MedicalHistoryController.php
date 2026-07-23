<?php

namespace App\Http\Controllers;

use App\Models\MedicalHistory;
use App\Models\Patient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class MedicalHistoryController extends Controller
{
    public function store(Request $request, Patient $patient): RedirectResponse
    {
        $data = $this->validateData($request);

        $patient->medicalHistories()->create([
            'condition' => $data['condition'],
            'description' => $data['description'] ?? null,
            'diagnosis_date' => $data['diagnosis_date'] ?? now(),
            'treatment' => $data['treatment'] ?? null,
            'status' => $data['status'],
            'notes' => $data['notes'] ?? null,
        ]);

        return back();
    }

    public function update(Request $request, Patient $patient, MedicalHistory $medicalHistory): RedirectResponse
    {
        $data = $this->validateData($request);

        $medicalHistory->update([
            'condition' => $data['condition'],
            'description' => $data['description'] ?? null,
            'diagnosis_date' => ($data['diagnosis_date'] ?? null) ?: $medicalHistory->diagnosis_date,
            'treatment' => $data['treatment'] ?? null,
            'status' => $data['status'],
            'notes' => $data['notes'] ?? null,
        ]);

        return back();
    }

    public function destroy(Patient $patient, MedicalHistory $medicalHistory): RedirectResponse
    {
        $medicalHistory->delete();

        return back();
    }

    private function validateData(Request $request): array
    {
        return $request->validate([
            'condition' => 'required|string|max:255',
            'description' => 'nullable|string',
            'diagnosis_date' => 'nullable|date',
            'treatment' => 'nullable|string|max:255',
            'status' => 'required|string|in:active,resolved,chronic',
            'notes' => 'nullable|string',
        ]);
    }
}
