<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class UpdatePatientRequest extends StorePatientRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->can('patient.edit');
    }

    public function rules(): array
    {
        $rules = parent::rules();

        $rules['patient_number'] = [
            'nullable', 'string', 'max:50',
            Rule::unique('patients', 'patient_number')->ignore($this->route('patient')),
        ];

        return $rules;
    }
}
