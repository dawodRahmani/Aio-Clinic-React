<?php

namespace App\Console\Commands;

use App\Models\Appointment;
use App\Models\User;
use App\Notifications\AppointmentNotification;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Notification;

class SendAppointmentReminders extends Command
{
    protected $signature = 'appointments:remind';

    protected $description = 'Send upcoming appointment reminders';

    public function handle(): int
    {
        $now = now();
        $this->info('Starting appointment reminder check at: '.$now->format('Y-m-d H:i:s'));

        // Scheduled appointments in the next 24 hours (with some buffer).
        $tomorrow = $now->copy()->addHours(24);

        $appointments = Appointment::with(['patient', 'dentist'])
            ->whereBetween('appointment_date', [
                $now->copy()->startOfDay(),
                $tomorrow->copy()->endOfDay(),
            ])
            ->where('status', 'scheduled')
            ->get();

        $this->info('Found '.$appointments->count().' scheduled appointments in the next 24 hours');

        $sentCount = 0;

        foreach ($appointments as $appointment) {
            try {
                $appointmentDateTime = Carbon::parse(
                    $appointment->appointment_date->toDateString()
                        .' '
                        .($appointment->appointment_time?->format('H:i:s') ?? '00:00:00')
                );

                $hoursUntil = $now->diffInHours($appointmentDateTime, false);

                $this->info('Checking appointment '.$appointment->id.': '
                    .$appointmentDateTime->format('Y-m-d H:i').' ('.round($hoursUntil).' hours away)');
            } catch (\Exception $e) {
                $this->error('Failed to parse appointment '.$appointment->id.' datetime: '.$e->getMessage());

                continue;
            }

            // Remind when the appointment is ~24 hours away (1 hour tolerance,
            // matching DCMIS SendAppointmentReminders).
            if ($hoursUntil >= 23 && $hoursUntil <= 25) {
                $message = 'Reminder: You have an appointment tomorrow at '.$appointmentDateTime->format('Y-m-d H:i');

                try {
                    // Admin roles
                    $admins = User::role(['admin', 'super_admin'])->get();
                    if ($admins->isNotEmpty()) {
                        Notification::send($admins, new AppointmentNotification($appointment, $message));
                        $this->info('Sent reminder to '.$admins->count().' admin(s)');
                    }

                    // Assigned doctor
                    if ($appointment->dentist) {
                        $appointment->dentist->notify(new AppointmentNotification($appointment, $message));
                        $this->info('Sent reminder to doctor: '.$appointment->dentist->name);
                    }

                    $sentCount++;
                } catch (\Exception $e) {
                    $this->error('Failed to send reminder for appointment '.$appointment->id.': '.$e->getMessage());
                }
            }
        }

        $this->info('Sent '.$sentCount.' appointment reminders');

        return static::SUCCESS;
    }
}
