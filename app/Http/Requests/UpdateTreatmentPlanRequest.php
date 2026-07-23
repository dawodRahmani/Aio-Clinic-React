<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateTreatmentPlanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('treatment_plan.edit');
    }

    public function rules(): array
    {
        return [
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after:start_date'],
            'doctor_id' => ['required', 'exists:users,id'],
            'status' => ['required', 'in:pending,in_progress,completed,cancelled'],
            // DCMIS EditTreatementPlan used min:3 on edit (vs min:10 on create).
            'description' => ['required', 'string', 'min:3'],

            // Tooth-specific treatments — existing rows are rewritten from this array.
            'items' => ['array'],
            'items.*.service_id' => ['required', 'exists:services,id'],
            'items.*.quadrant' => ['required', 'in:Q1,Q2,Q3,Q4'],
            'items.*.tooth_number' => ['required', 'in:1,2,3,4,5,6,7,8,A,B,C,D,E'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
            'items.*.price' => ['nullable', 'numeric', 'min:0'],
            'items.*.note' => ['nullable', 'string'],

            // General services — items with an id are updated, without an id created,
            // and existing general rows missing from the array are deleted.
            'general_services' => ['array'],
            'general_services.*.id' => ['nullable', 'integer', 'exists:treatement_plan_items,id'],
            'general_services.*.service_id' => ['required', 'exists:services,id'],
            'general_services.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
            'general_services.*.price' => ['nullable', 'numeric', 'min:0'],
            'general_services.*.note' => ['nullable', 'string'],
        ];
    }
}
