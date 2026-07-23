<?php

namespace App\Mail;

use App\Models\Appointment;
use App\Models\Setting;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AppointmentReminderMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Appointment $appointment,
        public ?Setting $setting = null,
    ) {}

    public function envelope(): Envelope
    {
        $clinicName = $this->setting?->clinic_name_dari
            ?: ($this->setting?->clinic_name ?: config('app.name'));

        return new Envelope(
            subject: 'یادآوری وقت ملاقات — '.$clinicName,
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.appointment-reminder',
            with: [
                'appointment' => $this->appointment,
                'clinicName' => $this->setting?->clinic_name_dari
                    ?: ($this->setting?->clinic_name ?: config('app.name')),
                'patientName' => $this->appointment->patient?->full_name,
                'doctorName' => $this->appointment->dentist?->name,
                'date' => $this->appointment->appointment_date->format('Y-m-d'),
                'time' => $this->appointment->appointment_time?->format('H:i'),
            ],
        );
    }
}
