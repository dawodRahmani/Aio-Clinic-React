<?php

namespace App\Http\Controllers;

use App\Models\Patient;
use App\Models\VisitNote;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class VisitNoteController extends Controller
{
    public function store(Request $request, Patient $patient): RedirectResponse
    {
        $patient->visitNotes()->create($this->validateData($request));

        return back();
    }

    public function update(Request $request, VisitNote $visitNote): RedirectResponse
    {
        $visitNote->update($this->validateData($request));

        return back();
    }

    public function destroy(VisitNote $visitNote): RedirectResponse
    {
        $visitNote->delete();

        return back();
    }

    /** DCMIS PatientVisitNotes rules — all clinical fields optional. */
    private function validateData(Request $request): array
    {
        $data = $request->validate([
            'appointment_id' => 'nullable|exists:appointments,id',
            'doctor_id' => 'nullable|exists:users,id',
            'chief_complaint' => 'nullable|string',
            'clinical_findings' => 'nullable|string',
            'procedures_performed' => 'nullable|string',
            'anesthesia_type' => 'nullable|string|max:255',
            'anesthesia_dose' => 'nullable|string|max:255',
            'anesthesia_teeth' => 'nullable|string|max:255',
            'patient_instructions' => 'nullable|string',
            'next_visit_plan' => 'nullable|string',
            'notes' => 'nullable|string',
        ]);

        // Livewire always sent every field — absent nullable fields clear the value.
        return [
            'appointment_id' => $data['appointment_id'] ?? null,
            'doctor_id' => $data['doctor_id'] ?? null,
            'chief_complaint' => $data['chief_complaint'] ?? null,
            'clinical_findings' => $data['clinical_findings'] ?? null,
            'procedures_performed' => $data['procedures_performed'] ?? null,
            'anesthesia_type' => $data['anesthesia_type'] ?? null,
            'anesthesia_dose' => $data['anesthesia_dose'] ?? null,
            'anesthesia_teeth' => $data['anesthesia_teeth'] ?? null,
            'patient_instructions' => $data['patient_instructions'] ?? null,
            'next_visit_plan' => $data['next_visit_plan'] ?? null,
            'notes' => $data['notes'] ?? null,
        ];
    }
}
