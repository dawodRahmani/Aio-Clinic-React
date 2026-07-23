<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAppointmentRequest;
use App\Http\Requests\UpdateAppointmentRequest;
use App\Mail\AppointmentReminderMail;
use App\Models\Appointment;
use App\Models\Patient;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\AppointmentNotification;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AppointmentController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Appointment::with(['patient', 'dentist'])
            ->orderByDesc('appointment_date')
            ->orderByRaw('time(appointment_time) desc');

        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }

        if ($request->filled('date')) {
            $query->whereDate('appointment_date', $request->date);
        }

        if ($request->filled('search')) {
            $query->whereHas('patient', function ($q) use ($request) {
                $q->where('full_name', 'like', '%'.$request->search.'%')
                    ->orWhere('patient_code', 'like', '%'.$request->search.'%')
                    ->orWhere('phone', 'like', '%'.$request->search.'%');
            });
        }

        $appointments = $query->paginate(10)->withQueryString()
            ->through(fn (Appointment $a) => $this->format($a));

        return Inertia::render('appointments/index', [
            'appointments' => $appointments,
            'doctors' => $this->doctorOptions(),
            'filters' => $request->only(['status', 'date', 'search']),
        ]);
    }

    /**
     * Shared create action — the booking page, the calendar and the
     * patient-profile Appointments tab all POST here.
     */
    public function store(StoreAppointmentRequest $request): RedirectResponse
    {
        $appointment = Appointment::create([
            ...$request->validated(),
            'status' => $request->input('status') ?: 'scheduled',
        ]);

        $this->sendAppointmentNotifications($appointment->load(['patient', 'dentist']));

        return back()->with('success', 'Appointment created successfully.');
    }

    public function update(UpdateAppointmentRequest $request, Appointment $appointment): RedirectResponse
    {
        $appointment->update($request->validated());

        return back()->with('success', 'Appointment updated successfully.');
    }

    public function updateStatus(Request $request, Appointment $appointment): RedirectResponse
    {
        abort_unless($request->user()->can('appointment.edit'), 403);

        $data = $request->validate([
            'status' => 'required|in:scheduled,completed,cancelled',
        ]);

        $appointment->update($data);

        return back()->with('success', 'Appointment status updated.');
    }

    public function destroy(Appointment $appointment): RedirectResponse
    {
        $appointment->delete();

        return back()->with('success', 'Appointment deleted.');
    }

    /**
     * Day / week calendar (params: view=day|week, date=Y-m-d).
     */
    public function calendar(Request $request): Response
    {
        $view = $request->input('view', 'day') === 'week' ? 'week' : 'day';
        $date = Carbon::parse($request->input('date', today()->toDateString()));

        if ($view === 'week') {
            // DCMIS week starts on Saturday.
            $start = $date->copy()->startOfWeek(Carbon::SATURDAY);
            $end = $start->copy()->addDays(6);
        } else {
            $start = $date->copy();
            $end = $date->copy();
        }

        $appointments = Appointment::with(['patient', 'dentist'])
            ->whereBetween('appointment_date', [$start->copy()->startOfDay(), $end->copy()->endOfDay()])
            ->orderBy('appointment_date')
            ->orderByRaw('time(appointment_time)')
            ->get()
            ->map(fn (Appointment $a) => $this->format($a));

        return Inertia::render('appointment-calendar', [
            'appointments' => $appointments,
            'doctors' => $this->doctorOptions(),
            'view' => $view,
            'date' => $date->toDateString(),
            'range' => [
                'start' => $start->toDateString(),
                'end' => $end->toDateString(),
            ],
        ]);
    }

    /**
     * Patient type-ahead used by the booking forms (JSON).
     */
    public function searchPatients(Request $request): JsonResponse
    {
        $term = trim((string) $request->input('q', ''));

        if ($term === '') {
            return response()->json([]);
        }

        $patients = Patient::query()
            ->where(function ($q) use ($term) {
                $q->where('full_name', 'like', "%{$term}%")
                    ->orWhere('surname', 'like', "%{$term}%")
                    ->orWhere('patient_code', 'like', "%{$term}%")
                    ->orWhere('phone', 'like', "%{$term}%");
            })
            ->orderBy('full_name')
            ->limit(8)
            ->get(['id', 'full_name', 'patient_code', 'phone']);

        return response()->json($patients);
    }

    /**
     * Patient Context Panel data (JSON).
     */
    public function patientContext(Patient $patient): JsonResponse
    {
        $lastAppointment = $patient->appointments()
            ->orderByDesc('appointment_date')
            ->orderByRaw('time(appointment_time) desc')
            ->first();

        $plans = $patient->treatmentPlans()->with('payment')->get();

        $outstandingBalance = (float) $plans->sum(
            fn ($plan) => (float) ($plan->payment?->remaining_amount ?? 0)
        );

        return response()->json([
            'id' => $patient->id,
            'full_name' => $patient->full_name,
            'surname' => $patient->surname,
            'patient_code' => $patient->patient_code,
            'blood_type' => $patient->blood_type,
            'last_appointment' => $lastAppointment ? [
                'date' => $lastAppointment->appointment_date->toDateString(),
                'status' => $lastAppointment->status,
            ] : null,
            'outstanding_balance' => $outstandingBalance,
            'active_plans_count' => $plans->where('status', '!=', 'completed')->count(),
            'medical_alerts' => $patient->medicalConditions()->pluck('value')->values(),
        ]);
    }

    /**
     * Send a reminder email to the appointment's patient using the
     * SMTP configuration stored in Settings.
     */
    public function sendEmail(Appointment $appointment): RedirectResponse
    {
        $appointment->load(['patient', 'dentist']);
        $setting = Setting::first();

        if (! $setting?->mail_enabled || ! $setting->smtp_host) {
            throw ValidationException::withMessages([
                'email' => 'Email sending is not enabled. Configure SMTP in settings first.',
            ]);
        }

        if (! $appointment->patient?->email) {
            throw ValidationException::withMessages([
                'email' => 'This patient has no email address.',
            ]);
        }

        // Most SMTP providers (Hostinger included) reject any sender address
        // that is not the authenticated mailbox. Fall back to the username and
        // only honour a custom from-address when it matches that mailbox.
        $fromAddress = $setting->smtp_from_address ?: $setting->smtp_username;

        if (strcasecmp($fromAddress, (string) $setting->smtp_username) !== 0) {
            $fromAddress = $setting->smtp_username;
        }

        config([
            'mail.mailers.smtp.host' => $setting->smtp_host,
            'mail.mailers.smtp.port' => $setting->smtp_port ?: 587,
            'mail.mailers.smtp.username' => $setting->smtp_username,
            'mail.mailers.smtp.password' => $setting->smtp_password,
            'mail.mailers.smtp.encryption' => $setting->smtp_encryption,
            'mail.from.address' => $fromAddress,
            'mail.from.name' => $setting->smtp_from_name ?: ($setting->clinic_name ?? config('app.name')),
        ]);

        try {
            Mail::mailer('smtp')
                ->to($appointment->patient->email)
                ->send(new AppointmentReminderMail($appointment, $setting));
        } catch (\Throwable $e) {
            Log::error('Appointment reminder email failed: '.$e->getMessage(), [
                'appointment_id' => $appointment->id,
            ]);

            throw ValidationException::withMessages([
                'email' => 'Failed to send the reminder email. '.$e->getMessage(),
            ]);
        }

        return back()->with('success', 'Reminder email sent.');
    }

    /**
     * DB notifications on creation: assigned doctor + admins + receptionists
     * (matches DCMIS AppointmentBooking::sendAppointmentNotifications).
     */
    private function sendAppointmentNotifications(Appointment $appointment): void
    {
        try {
            $displayDate = $appointment->appointment_date->format('Y-m-d');
            $displayTime = $appointment->appointment_time?->format('g:i A');

            $doctorName = $appointment->dentist?->name ?? '—';
            $message = "New appointment scheduled: {$appointment->patient->full_name} with Dr. {$doctorName} on {$displayDate} at {$displayTime}";

            // 1. Assigned doctor
            $appointment->dentist?->notify(new AppointmentNotification($appointment, $message));

            // 2. Admin roles
            $admins = User::role(['admin', 'super_admin'])->get();
            if ($admins->isNotEmpty()) {
                Notification::send($admins, new AppointmentNotification($appointment, $message));
            }

            // 3. Receptionists
            $receptionists = User::role('receptionist')->get();
            if ($receptionists->isNotEmpty()) {
                Notification::send($receptionists, new AppointmentNotification($appointment, $message));
            }
        } catch (\Throwable $e) {
            Log::error('Failed to send appointment notifications: '.$e->getMessage(), [
                'appointment_id' => $appointment->id,
            ]);
        }
    }

    private function doctorOptions(): array
    {
        return User::role('doctor')
            ->orderBy('name')
            ->get(['id', 'name'])
            ->toArray();
    }

    /**
     * Canonical Appointment row shape shared with the frontend.
     */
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
