<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreTreatmentPlanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('treatment_plan.create');
    }

    public function rules(): array
    {
        return [
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after:start_date'],
            'doctor_id' => ['required', 'exists:users,id'],
            'status' => ['required', 'in:pending,in_progress,completed,cancelled'],
            'description' => ['required', 'string', 'min:10'],

            // Tooth-specific treatments (danfa line-items: one row per procedure on a tooth).
            'items' => ['array'],
            'items.*.service_id' => ['required', 'exists:services,id'],
            'items.*.quadrant' => ['required', 'in:Q1,Q2,Q3,Q4'],
            // Adult teeth 1-8 or primary teeth A-E (DCMIS dentition grid).
            'items.*.tooth_number' => ['required', 'in:1,2,3,4,5,6,7,8,A,B,C,D,E'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
            // Optional unit-price override; defaults to the service base price.
            'items.*.price' => ['nullable', 'numeric', 'min:0'],
            'items.*.note' => ['nullable', 'string'],

            // General / external services (no tooth or quadrant).
            'general_services' => ['array'],
            'general_services.*.service_id' => ['required', 'exists:services,id'],
            'general_services.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
            'general_services.*.price' => ['nullable', 'numeric', 'min:0'],
            'general_services.*.note' => ['nullable', 'string'],
        ];
    }
}
