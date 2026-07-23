<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePatientRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->can('patient.create');
    }

    public function rules(): array
    {
        return [
            'full_name' => 'required|string|max:255',
            'surname' => 'nullable|string|max:255',
            'father_name' => 'nullable|string|max:255',
            'patient_number' => [
                'nullable', 'string', 'max:50',
                Rule::unique('patients', 'patient_number'),
            ],
            'age' => 'nullable|integer|min:0|max:150',
            'sex' => 'required|in:M,F',
            'marital_status' => 'nullable|in:single,married,divorced,widowed,unknown',
            'occupation' => 'nullable|string|max:255',
            'phone' => 'nullable|string|max:20',
            'relative_phone' => 'nullable|string|max:20',
            'email' => 'nullable|email|max:255',
            'blood_type' => 'nullable|in:A+,A-,B+,B-,AB+,AB-,O+,O-,Unknown',
            'address' => 'nullable|string|max:255',
            'reg_date' => 'nullable|date',
            'assigned_doctor_id' => 'nullable|exists:users,id',
            'photo' => 'nullable|image|max:4096',
            'notes' => 'nullable|string|max:2000',

            // Dynamic checkbox sections
            'medical_conditions' => 'nullable|array',
            'medical_conditions.*' => 'string|max:255',
            'treatments' => 'nullable|array',
            'treatments.*' => 'string|max:255',
            'habits' => 'nullable|array',
            'habits.*' => 'string|max:255',

            // Pain history
            'pain' => 'nullable|array',
            'pain.has_pain' => 'nullable|boolean',
            'pain.onset' => 'nullable|string|max:255',
            'pain.duration' => 'nullable|string|max:255',
            'pain.nature' => 'nullable|string|max:255',
            'pain.character' => 'nullable|string|max:255',
            'pain.aggravating' => 'nullable|string|max:255',
            'pain.relieving' => 'nullable|string|max:255',
            'pain.remarks' => 'nullable|string|max:1000',
        ];
    }
}
