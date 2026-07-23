<?php

namespace App\Http\Controllers;

use App\Models\Expense;
use App\Models\LabPayment;
use App\Models\Payment_item;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Simple financial report: for a chosen date range, three date-ordered
 * sections — money taken from patients, lab payments, and expenses — plus a
 * small totals summary. Income comes from payment_items + lab payments;
 * outflow from approved expenses.
 */
class FinancialReportController extends Controller
{
    public function index(Request $request): Response
    {
        $preset = $request->input('preset', 'today');

        [$from, $to] = $this->resolveRange($preset, $request->input('from'), $request->input('to'));

        return Inertia::render('financial-report/index', [
            'filters' => [
                'preset' => $preset,
                'from' => $from->toDateString(),
                'to' => $to->toDateString(),
            ],
            'summary' => $this->buildSummary($from, $to),
            'patientPayments' => $this->patientPayments($from, $to),
            'labPayments' => $this->labPayments($from, $to),
            'expenses' => $this->expenses($from, $to),
        ]);
    }

    /** Preset boundaries (today/week/month/last_month/year/custom). */
    private function resolveRange(string $preset, ?string $from, ?string $to): array
    {
        $gregorianFrom = match ($preset) {
            'today' => Carbon::now()->toDateString(),
            'week' => Carbon::now()->startOfWeek()->toDateString(),
            'month' => Carbon::now()->startOfMonth()->toDateString(),
            'last_month' => Carbon::now()->subMonth()->startOfMonth()->toDateString(),
            'year' => Carbon::now()->startOfYear()->toDateString(),
            default => $from ?: Carbon::now()->toDateString(),
        };

        $gregorianTo = match ($preset) {
            'today' => Carbon::now()->toDateString(),
            'week' => Carbon::now()->endOfWeek()->toDateString(),
            'month' => Carbon::now()->endOfMonth()->toDateString(),
            'last_month' => Carbon::now()->subMonth()->endOfMonth()->toDateString(),
            'year' => Carbon::now()->endOfYear()->toDateString(),
            default => $to ?: Carbon::now()->toDateString(),
        };

        return [
            Carbon::parse($gregorianFrom)->startOfDay(),
            Carbon::parse($gregorianTo)->endOfDay(),
        ];
    }

    /** Totals for the period: patient income, lab income, expenses, net. */
    private function buildSummary(Carbon $from, Carbon $to): array
    {
        $patient = Payment_item::whereBetween('created_at', [$from, $to])
            ->selectRaw('SUM(amount) as total, COUNT(*) as count')
            ->first();

        $lab = LabPayment::whereBetween('payment_date', [$from, $to])
            ->selectRaw('SUM(amount) as total, COUNT(*) as count')
            ->first();

        $expense = Expense::whereBetween('expense_date', [$from, $to])
            ->approved()
            ->selectRaw('SUM(amount) as total, COUNT(*) as count')
            ->first();

        $patientIncome = (float) ($patient->total ?? 0);
        $labIncome = (float) ($lab->total ?? 0);
        $totalExpenses = (float) ($expense->total ?? 0);
        $totalIncome = $patientIncome + $labIncome;

        return [
            'patient_income' => $patientIncome,
            'lab_income' => $labIncome,
            'total_income' => $totalIncome,
            'total_expenses' => $totalExpenses,
            'net_balance' => $totalIncome - $totalExpenses,
            'patient_tx_count' => (int) ($patient->count ?? 0),
            'lab_tx_count' => (int) ($lab->count ?? 0),
            'expense_count' => (int) ($expense->count ?? 0),
        ];
    }

    /** Money taken from patients in the period, newest first. */
    private function patientPayments(Carbon $from, Carbon $to): array
    {
        return Payment_item::with(['payment.treatmentPlan.patient'])
            ->whereBetween('created_at', [$from, $to])
            ->orderByDesc('created_at')
            ->get()
            ->map(fn ($item) => [
                'date' => $item->created_at->toDateString(),
                'patient' => $item->payment?->treatmentPlan?->patient?->full_name ?? '—',
                'ref' => $item->reference_number ?: '—',
                'amount' => (float) $item->amount,
            ])
            ->toArray();
    }

    /** Lab payments in the period, newest first. */
    private function labPayments(Carbon $from, Carbon $to): array
    {
        return LabPayment::with(['order.patient', 'order.laboratory'])
            ->whereBetween('payment_date', [$from, $to])
            ->orderByDesc('payment_date')
            ->get()
            ->map(fn ($p) => [
                'date' => $p->payment_date?->toDateString(),
                'lab' => $p->order?->laboratory?->name ?? '—',
                'patient' => $p->order?->patient?->full_name ?? '—',
                'method' => $p->payment_method ?: '—',
                'amount' => (float) $p->amount,
                'ref' => $p->reference_number ?: '—',
            ])
            ->toArray();
    }

    /** Approved expenses in the period, newest first. */
    private function expenses(Carbon $from, Carbon $to): array
    {
        return Expense::whereBetween('expense_date', [$from, $to])
            ->approved()
            ->orderByDesc('expense_date')
            ->get()
            ->map(fn ($e) => [
                'date' => $e->expense_date?->toDateString(),
                'title' => $e->title,
                'type' => $e->type,
                'method' => $e->payment_method ?: '—',
                'amount' => (float) $e->amount,
            ])
            ->toArray();
    }
}
