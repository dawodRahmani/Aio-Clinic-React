<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * DCMIS Prescription\Write::save() validation, ported to a FormRequest.
 *
 * Two modes:
 *  - existing → patient_id required
 *  - walkin   → walk_in_name required, patient_id stays null
 */
class StorePrescriptionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->can('prescription.create');
    }

    public function rules(): array
    {
        return [
            'mode' => 'required|in:existing,walkin',
            'patient_id' => 'nullable|exists:patients,id|required_if:mode,existing',
            'walk_in_name' => 'nullable|string|max:255|required_if:mode,walkin',
            'walk_in_age' => 'nullable|integer|min:0|max:200',
            'walk_in_sex' => 'nullable|in:M,F',
            'walk_in_phone' => 'nullable|string|max:32',
            'walk_in_address' => 'nullable|string|max:255',
            'template_id' => 'nullable|exists:prescription_templates,id',
            'instructions' => 'nullable|string',
            'vitals' => 'nullable|array',
            'vitals.*' => 'nullable|string|max:64',
            'symptoms' => 'nullable|array',
            'symptoms.*' => 'string|max:255',
            'lab_findings' => 'nullable|array',
            'lab_findings.*' => 'string|max:255',
            'diagnoses' => 'nullable|array',
            'diagnoses.*' => 'string|max:255',
            'items' => 'required|array|min:1',
            'items.*.medicine_name' => 'required|string|max:255',
            'items.*.strength' => 'nullable|string|max:64',
            'items.*.form' => 'nullable|string|max:64',
            'items.*.dosage' => 'required|string|max:64',
            'items.*.frequency' => 'required|string|max:64',
            'items.*.duration' => 'required|string|max:64',
            'items.*.note' => 'nullable|string|max:255',
        ];
    }

    public function messages(): array
    {
        return [
            'items.required' => 'Add at least one drug to the prescription.',
            'items.min' => 'Add at least one drug to the prescription.',
            'patient_id.required_if' => 'Pick a patient from the search results.',
            'walk_in_name.required_if' => 'The walk-in patient name is required.',
        ];
    }
}
