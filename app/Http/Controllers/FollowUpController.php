<?php

namespace App\Http\Controllers;

use App\Models\FollowUp;
use App\Models\Patient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

/**
 * Patient follow-ups tab (ported from DCMIS Livewire\PatientFollowUps).
 */
class FollowUpController extends Controller
{
    public function store(Request $request, Patient $patient): RedirectResponse
    {
        $data = $this->validateFollowUp($request);

        FollowUp::create([
            'patient_id' => $patient->id,
            'doctor_id' => $data['doctor_id'],
            'appointment_id' => $data['appointment_id'] ?? null,
            // DCMIS auto-sets the current date on create when none is given.
            'follow_up_date' => $data['follow_up_date'] ?? now()->toDateString(),
            'follow_up_time' => $data['follow_up_time'],
            'status' => $data['status'],
            'notes' => $data['notes'] ?? null,
            'treatment_progress' => $data['treatment_progress'] ?? null,
        ]);

        return back();
    }

    public function update(Request $request, FollowUp $followUp): RedirectResponse
    {
        $data = $this->validateFollowUp($request);

        $followUp->update([
            'doctor_id' => $data['doctor_id'],
            'appointment_id' => $data['appointment_id'] ?? null,
            'follow_up_date' => $data['follow_up_date'] ?? $followUp->follow_up_date,
            'follow_up_time' => $data['follow_up_time'],
            'status' => $data['status'],
            'notes' => $data['notes'] ?? null,
            'treatment_progress' => $data['treatment_progress'] ?? null,
        ]);

        return back();
    }

    public function updateStatus(Request $request, FollowUp $followUp): RedirectResponse
    {
        $data = $request->validate([
            'status' => 'required|in:scheduled,completed,cancelled',
        ]);

        $followUp->update(['status' => $data['status']]);

        return back();
    }

    public function destroy(FollowUp $followUp): RedirectResponse
    {
        $followUp->delete();

        return back();
    }

    /** DCMIS PatientFollowUps rules. */
    private function validateFollowUp(Request $request): array
    {
        return $request->validate([
            'follow_up_date' => 'nullable|date',
            'follow_up_time' => 'required',
            'doctor_id' => 'required|exists:users,id',
            'appointment_id' => 'nullable|exists:appointments,id',
            'status' => 'required|in:scheduled,completed,cancelled',
            'notes' => 'nullable|string',
            'treatment_progress' => 'nullable|string',
        ]);
    }
}
