<?php

namespace App\Http\Requests;

use App\Models\LabOrder;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Lab order editing — DCMIS Livewire\Admin\OrderEdit::rules()
 * (same as create, plus a required status).
 */
class UpdateLabOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->can('lab.orders.edit');
    }

    public function rules(): array
    {
        return [
            'patient_id' => 'required|exists:patients,id',
            'order_date' => 'required|date',
            'due_date' => 'nullable|date|after_or_equal:order_date',
            'status' => 'required|in:'.implode(',', LabOrder::statuses()),
            'notes' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.lab_service_id' => 'required|exists:lab_services,id',
            'items.*.tooth_numbers' => 'nullable|string|max:255',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.notes' => 'nullable|string',
        ];
    }
}
