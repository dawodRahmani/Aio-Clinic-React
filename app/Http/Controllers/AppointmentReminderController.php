<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use Carbon\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class AppointmentReminderController extends Controller
{
    /**
     * Upcoming scheduled appointments within the next 24 hours,
     * with a human "time until" (DCMIS AppointmentReminders).
     */
    public function index(): Response
    {
        $now = now();
        $cutoff = $now->copy()->addHours(24);

        $appointments = Appointment::with(['patient', 'dentist'])
            ->where('status', 'scheduled')
            ->whereBetween('appointment_date', [
                $now->copy()->startOfDay(),
                $cutoff->copy()->endOfDay(),
            ])
            ->get()
            ->map(function (Appointment $a) use ($now) {
                $dateTime = Carbon::parse(
                    $a->appointment_date->toDateString().' '.($a->appointment_time?->format('H:i:s') ?? '00:00:00')
                );

                return [
                    'appointment' => $this->format($a),
                    'date_time' => $dateTime,
                    'is_future' => $dateTime->greaterThan($now),
                ];
            })
            ->filter(fn ($row) => $row['is_future'] && $row['date_time']->lessThanOrEqualTo($now->copy()->addHours(24)))
            ->sortBy('date_time')
            ->values()
            ->map(function ($row) use ($now) {
                $totalMinutes = (int) $now->diffInMinutes($row['date_time']);
                $hours = intdiv($totalMinutes, 60);
                $minutes = $totalMinutes % 60;

                return [
                    ...$row['appointment'],
                    'time_until' => $hours >= 1 ? "{$hours}h {$minutes}m" : "{$minutes} minutes",
                    'hours_until' => $hours,
                    'minutes_until' => $totalMinutes,
                ];
            });

        return Inertia::render('appointment-reminders', [
            'reminders' => $appointments,
            'reminder_count' => $appointments->count(),
        ]);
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
        ];
    }
}
