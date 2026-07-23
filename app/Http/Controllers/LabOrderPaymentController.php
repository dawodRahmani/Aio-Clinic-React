<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreLabPaymentRequest;
use App\Models\LabOrder;
use App\Models\LabPayment;
use App\Models\Setting;
use App\Services\LedgerService;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Payments against a lab order (ported from DCMIS
 * Livewire\Admin\LabOrderPayments). Creating a LabPayment fires the model
 * event that rolls paid_amount / balance_due up to the order and
 * auto-completes it when the balance reaches zero.
 */
class LabOrderPaymentController extends Controller
{
    public function store(StoreLabPaymentRequest $request, LabOrder $order): RedirectResponse
    {
        // DCMIS blocks the modal entirely once the order is settled.
        if ($order->balance_due <= 0) {
            throw ValidationException::withMessages([
                'amount' => __('This order is already fully paid.'),
            ]);
        }

        $data = $request->validated();

        // Record the payment and its ledger entry atomically so a failure in
        // either step never leaves an orphaned payment without a ledger record.
        DB::transaction(function () use ($order, $data) {
            $payment = LabPayment::create([
                'laboratory_id' => $order->laboratory_id,
                'lab_order_id' => $order->id,
                'payment_date' => now()->toDateString(), // DCMIS always uses today
                'amount' => $data['amount'],
                'payment_method' => 'Cash', // DCMIS default payment method
                'reference_number' => null,
                'notes' => $data['notes'] ?? null,
                'created_by' => Auth::id(),
            ]);

            // A lab payment is money paid out to the laboratory (a supplier), so
            // it must be recorded as an outflow in the single financial ledger.
            LedgerService::record(
                type: 'lab_payment',
                reference: 'LABPAY-'.$payment->id,
                description: 'پرداخت لابراتوار — '.($order->laboratory?->name ?? '').' — سفارش '.$order->order_number,
                amount: (float) $data['amount'],
                direction: 'out',
                category: 'lab',
            );
        });

        return back();
    }

    /** Single payment receipt — standalone printable HTML page. */
    public function invoice(LabPayment $payment): View
    {
        $payment->load(['laboratory', 'order.patient']);

        return view('print.lab-payment-invoice', [
            'payment' => $payment,
            'clinic' => Setting::first(),
        ]);
    }

    /** All payments of one order — standalone printable HTML page. */
    public function report(LabOrder $order): View
    {
        $order->load(['laboratory', 'patient', 'payments']);

        return view('print.lab-payment-report', [
            'order' => $order,
            'clinic' => Setting::first(),
        ]);
    }
}
