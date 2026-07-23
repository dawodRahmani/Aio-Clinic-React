<?php

namespace App\Http\Requests;

use App\Models\LabOrder;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Lab order payment — DCMIS Livewire\Admin\LabOrderPayments::rules():
 * the amount may never exceed the order's remaining balance.
 */
class StoreLabPaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->can('lab.orders.payments.create');
    }

    public function rules(): array
    {
        /** @var LabOrder $order */
        $order = $this->route('order');
        $maxAmount = (float) $order->balance_due;

        return [
            'amount' => "required|numeric|min:0.01|max:$maxAmount",
            'notes' => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        /** @var LabOrder $order */
        $order = $this->route('order');

        return [
            'amount.max' => __('Payment amount cannot exceed the remaining balance of :balance.', [
                'balance' => number_format((float) $order->balance_due, 2),
            ]),
        ];
    }
}
