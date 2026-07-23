<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use App\Models\Patient;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class WaitingRoomController extends Controller
{
    /**
     * Today's appointments grouped by check-in status (DCMIS WaitingRoom).
     */
    public function index(Request $request): Response
    {
        $query = Appointment::with(['patient', 'dentist'])
            ->whereDate('appointment_date', today())
            ->orderByRaw('time(appointment_time)');

        if ($request->filled('doctor') && $request->doctor !== 'all') {
            $query->where('dentist_id', $request->doctor);
        }

        $appointments = $query->get()->map(fn (Appointment $a) => $this->format($a));

        $groups = [
            'expected' => $appointments->filter(fn ($a) => in_array($a['check_in_status'], [null, 'scheduled'], true))->values(),
            'arrived' => $appointments->filter(fn ($a) => $a['check_in_status'] === 'arrived')->values(),
            'in_chair' => $appointments->filter(fn ($a) => $a['check_in_status'] === 'in_chair')->values(),
            'completed' => $appointments->filter(fn ($a) => in_array($a['check_in_status'], ['done', 'completed'], true))->values(),
            'no_show' => $appointments->filter(fn ($a) => $a['check_in_status'] === 'no_show')->values(),
        ];

        // Patient search results for the walk-in modal.
        $searchResults = [];
        $term = trim((string) $request->input('q', ''));
        if ($term !== '') {
            $searchResults = Patient::query()
                ->where(function ($q) use ($term) {
                    $q->where('full_name', 'like', "%{$term}%")
                        ->orWhere('surname', 'like', "%{$term}%")
                        ->orWhere('phone', 'like', "%{$term}%")
                        ->orWhere('patient_code', 'like', "%{$term}%");
                })
                ->orderBy('full_name')
                ->limit(8)
                ->get(['id', 'full_name', 'patient_code', 'phone']);
        }

        return Inertia::render('waiting-room', [
            'groups' => $groups,
            'doctors' => User::role('doctor')->orderBy('name')->get(['id', 'name'])->toArray(),
            'filters' => $request->only(['doctor', 'q']),
            'searchResults' => $searchResults,
        ]);
    }

    /**
     * Walk-in: add a patient straight to the waiting room ("arrived").
     */
    public function storeWalkIn(Request $request): RedirectResponse
    {
        abort_unless($request->user()->can('appointment.edit'), 403);

        $data = $request->validate([
            'patient_id' => 'required|exists:patients,id',
            'dentist_id' => 'nullable|exists:users,id',
        ]);

        // Prevent double-adding a patient who is already active in the room today.
        $alreadyWaiting = Appointment::whereDate('appointment_date', today())
            ->where('patient_id', $data['patient_id'])
            ->whereIn('check_in_status', ['scheduled', 'arrived', 'in_chair'])
            ->exists();

        if ($alreadyWaiting) {
            return back()->with('error', 'This patient is already in the waiting room today.');
        }

        $now = now();

        Appointment::create([
            'patient_id' => $data['patient_id'],
            'dentist_id' => $data['dentist_id'] ?? null,
            'appointment_date' => today(),
            'appointment_time' => $now,
            'status' => 'scheduled',
            'check_in_status' => 'arrived',
            'arrived_at' => $now,
        ]);

        return back()->with('success', 'Patient added to the waiting room.');
    }

    /**
     * Check-in transitions (DCMIS WaitingRoom::updateStatus):
     * arrived → sets arrived_at; in_chair → sets in_chair_at + called_at
     * (and arrived_at if missing); done/completed → also completes the
     * appointment itself.
     */
    public function updateStatus(Request $request, Appointment $appointment): RedirectResponse
    {
        abort_unless($request->user()->can('appointment.edit'), 403);

        $validated = $request->validate([
            'check_in_status' => 'required|in:arrived,in_chair,done,completed,no_show',
        ]);

        $status = $validated['check_in_status'] === 'completed' ? 'done' : $validated['check_in_status'];
        $now = now();

        $data = ['check_in_status' => $status];

        if ($status === 'arrived') {
            $data['arrived_at'] = $now;
        } elseif ($status === 'in_chair') {
            $data['in_chair_at'] = $now;
            $data['called_at'] = $now;
            if (is_null($appointment->arrived_at)) {
                $data['arrived_at'] = $now;
            }
        } elseif ($status === 'done') {
            $data['status'] = 'completed';
        } elseif ($status === 'no_show') {
            // Record the absence on the appointment itself so it drops out of
            // reminders and reports, not just the waiting-room board.
            $data['status'] = 'no_show';
        }

        $appointment->update($data);

        return back()->with('success', 'Patient status updated successfully.');
    }

    private function format(Appointment $a): array
    {
        return [
            'id' => $a->id,
            'patient' => $a->patient ? [
                'id' => $a->patient->id,
                'full_name' => $a->patient->full_name,
                'patient_code' => $a->patient->patient_code,
                'phone' => $a->patient->phone,
                'email' => $a->patient->email,
            ] : null,
            'dentist' => $a->dentist ? [
                'id' => $a->dentist->id,
                'name' => $a->dentist->name,
            ] : null,
            'appointment_date' => $a->appointment_date->toDateString(),
            'appointment_time' => $a->appointment_time?->format('H:i'),
            'status' => $a->status,
            'check_in_status' => $a->check_in_status,
            'room' => $a->room,
            'duration_minutes' => $a->duration_minutes,
            'arrived_at' => $a->arrived_at?->toISOString(),
            'called_at' => $a->called_at?->toISOString(),
            'in_chair_at' => $a->in_chair_at?->toISOString(),
            'created_at' => $a->created_at?->toISOString(),
            'updated_at' => $a->updated_at?->toISOString(),
        ];
    }
}
