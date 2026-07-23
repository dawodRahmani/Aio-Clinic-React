<?php

namespace App\Http\Requests;

class UpdateAppointmentRequest extends StoreAppointmentRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->can('appointment.edit');
    }
}
