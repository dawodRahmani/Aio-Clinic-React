<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Models\Payment_item;
use App\Models\Setting;
use App\Services\LedgerService;
use App\Support\Digits;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PaymentController extends Controller
{
    /**
     * Record a payment installment (DCMIS PatientPayments::processPayment).
     * Guards against overpaying, logs a Payment_item, moves the amount from
     * remaining to paid and refreshes the status.
     */
    public function pay(Request $request, Payment $payment): RedirectResponse
    {
        // Users may type amounts with Persian/Arabic keyboards.
        $request->merge(['amount' => Digits::toEnglishDigits($request->input('amount'))]);

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
        ]);

        $amount = (float) $validated['amount'];

        if ($amount > (float) $payment->remaining_amount) {
            return back()->withErrors(['amount' => __('Payment exceeds remaining amount.')]);
        }

        DB::transaction(function () use ($payment, $amount) {
            $item = Payment_item::create([
                'payment_id' => $payment->id,
                'amount' => $amount,
            ]);

            $payment->paid_amount = (float) $payment->paid_amount + $amount;
            $payment->remaining_amount = (float) $payment->remaining_amount - $amount;
            $payment->updatePaymentStatus(); // saves the model

            // Money received from the patient → income in the single ledger,
            // so it shows up in Accounting. Recorded atomically with the
            // installment so a payment can never exist without its ledger row.
            $patientName = $payment->treatmentPlan?->patient?->full_name;

            LedgerService::record(
                type: 'income',
                reference: 'PAY-'.$payment->id.'-'.$item->id,
                description: 'دریافت از بیمار'.($patientName ? ' — '.$patientName : ''),
                amount: $amount,
                direction: 'in',
                category: 'patient_payment',
            );
        });

        return back();
    }

    /**
     * Apply a discount (DCMIS PatientPayments::applyDiscount).
     * total discount = flat amount + percentage of the original amount;
     * total_amount = max(original - discount, 0); paid_amount is preserved.
     */
    public function discount(Request $request, Payment $payment): RedirectResponse
    {
        $request->merge([
            'discount_percentage' => Digits::toEnglishDigits($request->input('discount_percentage')) ?: 0,
            'discount_amount' => Digits::toEnglishDigits($request->input('discount_amount')) ?: 0,
        ]);

        $validated = $request->validate([
            'discount_percentage' => ['numeric', 'min:0', 'max:100'],
            'discount_amount' => ['numeric', 'min:0'],
        ]);

        // If original_amount was never set, seed it from the current total.
        $originalAmount = (float) ($payment->original_amount > 0 ? $payment->original_amount : $payment->total_amount);

        $discountPercentage = (float) ($validated['discount_percentage'] ?? 0);
        $discountAmount = (float) ($validated['discount_amount'] ?? 0);

        // Total discount = flat amount + percentage of the original amount.
        $totalDiscountAmount = $discountAmount;
        if ($discountPercentage > 0) {
            $totalDiscountAmount += ($originalAmount * $discountPercentage / 100);
        }

        // Final amount cannot go negative.
        $finalAmount = max($originalAmount - $totalDiscountAmount, 0);

        $payment->update([
            'original_amount' => $originalAmount,
            'discount_percentage' => $discountPercentage,
            'discount_amount' => $totalDiscountAmount,
            'total_amount' => $finalAmount,
            'remaining_amount' => max($finalAmount - (float) $payment->paid_amount, 0),
        ]);

        $payment->updatePaymentStatus();

        return back();
    }

    /** A4 payment invoice — standalone printable HTML page. */
    public function invoice(Payment $payment): View
    {
        $payment->load(['treatmentPlan.patient', 'treatmentPlan.doctor', 'paymentItems']);

        return view('print.payment-invoice', [
            'payment' => $payment,
            'clinic' => Setting::first(),
        ]);
    }

    /** 80mm thermal receipt — standalone printable HTML page. */
    public function thermal(Payment $payment): View
    {
        $payment->load(['treatmentPlan.patient']);

        return view('print.payment-thermal', [
            'payment' => $payment,
            'clinic' => Setting::first(),
        ]);
    }
}
