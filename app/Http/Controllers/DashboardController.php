<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\LabOrder;
use App\Models\LabPayment;
use App\Models\Patient;
use App\Models\Payment;
use App\Models\Payment_item;
use App\Models\Setting;
use App\Models\Visit;
use App\Support\ShamsiDate;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $today = today();
        $now = now();
        $monthStart = $now->copy()->startOfMonth();
        $monthEnd = $now->copy()->endOfMonth();

        $calendarType = Setting::first()?->calendar_type ?? 'shamsi';

        // Phase 7: income comes from patient payments (payment_items) + lab
        // payments — the LedgerEntry path is retired for reporting.
        $todayIncome = (float) Payment_item::whereDate('created_at', $today)->sum('amount')
            + (float) LabPayment::whereDate('payment_date', $today)->sum('amount');

        $monthIncome = (float) Payment_item::whereBetween('created_at', [
            $today->copy()->startOfMonth()->startOfDay(),
            $today->copy()->endOfDay(),
        ])->sum('amount')
            + (float) LabPayment::whereBetween('payment_date', [
                $today->copy()->startOfMonth()->startOfDay(),
                $today->copy()->endOfDay(),
            ])->sum('amount');

        $stats = [
            // ── Existing keys (kept for the current dashboard page) ─────
            'totalPatients' => Patient::count(),
            'todayAppointments' => Appointment::whereDate('appointment_date', $today)->whereNot('status', 'cancelled')->count(),
            'todayVisits' => Visit::whereDate('visit_date', $today)->count(),
            'unpaidVisits' => Visit::where('status', 'unpaid')->count(),
            'todayIncome' => $todayIncome,
            'monthIncome' => $monthIncome,

            // ── Phase 8: DCMIS DashboardController stat set (additive) ──
            'patientsThisMonth' => Patient::whereBetween('created_at', [$monthStart, $monthEnd])->count(),
            'activeAppointments' => Appointment::where('status', 'scheduled')->count(),
            'appointmentsToday' => Appointment::whereDate('appointment_date', $today)->count(),
            'appointmentsThisWeek' => Appointment::whereBetween('appointment_date', [
                $now->copy()->startOfWeek(), $now->copy()->endOfWeek(),
            ])->count(),
            'appointmentsThisMonth' => Appointment::whereBetween('appointment_date', [$monthStart, $monthEnd])->count(),
            'totalCollected' => (float) Payment::sum('paid_amount'),
            'totalRemaining' => (float) Payment::sum('remaining_amount'),
            'labPaid' => (float) LabPayment::sum('amount'),
            'pendingLabPayments' => (float) LabOrder::where('balance_due', '>', 0)->sum('balance_due'),
            // Current month, pending + approved (rejected excluded) — DCMIS parity.
            'monthlyExpenses' => (float) Expense::where('status', '!=', Expense::STATUS_REJECTED)
                ->whereBetween('expense_date', [$monthStart, $monthEnd])
                ->sum('amount'),
        ];

        $todaysAppointments = Appointment::with(['patient', 'doctor'])
            ->whereDate('appointment_date', $today)
            ->orderByRaw('time(appointment_time)')
            ->get()
            ->map(fn ($a) => [
                'id' => $a->id,
                'time' => $a->appointment_time?->format('H:i'),
                'status' => $a->status,
                'reason' => null, // column removed in the DCMIS appointments schema
                'patient_name' => $a->patient?->full_name ?? '—',
                'doctor_name' => $a->doctor?->name,
            ]);

        $recentVisits = Visit::with(['patient', 'doctor'])
            ->orderByDesc('visit_date')
            ->orderByDesc('id')
            ->limit(5)
            ->get()
            ->map(fn ($v) => [
                'id' => $v->id,
                'visit_date' => $v->visit_date->toDateString(),
                'patient_name' => $v->patient?->full_name ?? '—',
                'doctor_name' => $v->doctor?->name,
                'diagnosis' => $v->diagnosis,
                'fee' => (float) $v->fee,
                'status' => $v->status,
            ]);

        return Inertia::render('dashboard', [
            'stats' => $stats,
            'todaysAppointments' => $todaysAppointments,
            'recentVisits' => $recentVisits,

            // ── Phase 8: DCMIS chart + recent-activity props (additive) ──
            'expenseChartData' => $this->expenseChartData($monthStart, $monthEnd),
            'patientsTrendData' => $this->patientsTrendData($now, $monthEnd, $calendarType),
            'recentPatients' => $this->recentPatients($calendarType),
            'recentAppointments' => $this->recentAppointments($calendarType),
            'calendarType' => $calendarType,
            'currentDate' => ShamsiDate::format($today, $calendarType),
        ]);
    }

    /**
     * Expenses-this-month donut by category (DCMIS parity: pending + approved,
     * rejected excluded; every category slug mapped to its display label).
     *
     * @return array{labels: list<string>, series: list<float>}
     */
    private function expenseChartData(CarbonInterface $monthStart, CarbonInterface $monthEnd): array
    {
        $expenseTotals = Expense::where('status', '!=', Expense::STATUS_REJECTED)
            ->whereBetween('expense_date', [$monthStart, $monthEnd])
            ->selectRaw('type, SUM(amount) as total')
            ->groupBy('type')
            ->pluck('total', 'type');

        $categoriesBySlug = ExpenseCategory::all()->keyBy('slug');

        $labels = [];
        $series = [];
        foreach ($expenseTotals as $type => $total) {
            if ((float) $total <= 0) {
                continue;
            }
            $category = $categoriesBySlug->get($type);
            $labels[] = $category?->label ?? ucfirst(str_replace('_', ' ', (string) $type));
            $series[] = (float) $total;
        }

        return ['labels' => $labels, 'series' => $series];
    }

    /**
     * New-patients 6-month trend with Shamsi-aware month labels.
     *
     * @return array{labels: list<string>, data: list<int>}
     */
    private function patientsTrendData(CarbonInterface $now, CarbonInterface $monthEnd, string $calendarType): array
    {
        $monthExpr = DB::connection()->getDriverName() === 'sqlite'
            ? "strftime('%Y-%m', created_at)"
            : "DATE_FORMAT(created_at, '%Y-%m')";

        $trend = Patient::selectRaw("$monthExpr as month, COUNT(*) as count")
            ->whereBetween('created_at', [$now->copy()->subMonths(5)->startOfMonth(), $monthEnd])
            ->groupBy('month')
            ->orderBy('month')
            ->get();

        $labels = $trend->pluck('month')->map(function ($month) use ($calendarType) {
            if ($calendarType === 'shamsi') {
                $shamsi = ShamsiDate::toShamsi($month.'-15');
                if ($shamsi !== null) {
                    return substr($shamsi, 0, 7); // YYYY/MM
                }
            }

            return Carbon::createFromFormat('Y-m', $month)->format('M Y');
        });

        return [
            'labels' => $labels->values()->all(),
            'data' => $trend->pluck('count')->map(fn ($c) => (int) $c)->values()->all(),
        ];
    }

    /** @return Collection<int, array<string, mixed>> */
    private function recentPatients(string $calendarType)
    {
        return Patient::latest()->take(5)->get()->map(fn ($p) => [
            'id' => $p->id,
            'patient_code' => $p->patient_code,
            'full_name' => $p->full_name,
            'phone' => $p->phone,
            'created_at' => $p->created_at?->toDateString(),
            'formatted_date' => ShamsiDate::format($p->created_at, $calendarType),
        ]);
    }

    /** @return Collection<int, array<string, mixed>> */
    private function recentAppointments(string $calendarType)
    {
        return Appointment::with('patient')->latest()->take(5)->get()->map(fn ($a) => [
            'id' => $a->id,
            'patient_name' => $a->patient?->full_name ?? '—',
            'appointment_date' => $a->appointment_date?->toDateString(),
            'formatted_date' => ShamsiDate::format($a->appointment_date, $calendarType),
            'time' => $a->appointment_time?->format('H:i'),
            'status' => $a->status,
        ]);
    }
}
