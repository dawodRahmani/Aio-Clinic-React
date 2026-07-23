<?php

namespace App\Http\Requests;

use App\Models\Appointment;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StoreAppointmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->can('appointment.create');
    }

    public function rules(): array
    {
        return [
            'appointment_date' => 'required|date',
            'appointment_time' => 'required|date_format:H:i',
            'patient_id' => 'required|exists:patients,id',
            'dentist_id' => 'nullable|exists:users,id',
            'status' => 'nullable|in:scheduled,completed,cancelled',
            'room' => 'nullable|string|max:255',
            'duration_minutes' => 'nullable|integer|min:5|max:480',
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            if ($this->slotTaken()) {
                $validator->errors()->add('appointment_time', __('This time slot is already booked for the selected doctor.'));
            }
        });
    }

    /**
     * DCMIS slot-collision check: same dentist + date + time,
     * ignoring cancelled appointments (and self on update).
     */
    protected function slotTaken(): bool
    {
        if (! $this->input('dentist_id')) {
            return false;
        }

        // whereTime() tolerates both "H:i:s" and full datetime storage of the
        // datetime-cast appointment_time column.
        return Appointment::where('dentist_id', $this->input('dentist_id'))
            ->whereDate('appointment_date', $this->input('appointment_date'))
            ->whereTime('appointment_time', $this->input('appointment_time').':00')
            ->where('status', '!=', 'cancelled')
            ->when(
                $this->route('appointment'),
                fn ($query, $appointment) => $query->where('id', '!=', $appointment->id),
            )
            ->exists();
    }
}
