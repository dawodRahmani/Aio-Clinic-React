<?php

namespace App\Http\Controllers;

use App\Models\Patient;
use App\Models\Setting;
use Illuminate\Contracts\View\View;
use Illuminate\Http\Request;

/**
 * Printable patient records dossier — the user picks which sections (and which
 * treatment plans) to include; this renders a single branded A4 HTML page the
 * browser can print or save as PDF.
 */
class PatientReportController extends Controller
{
    /** All selectable sections, in the fixed order they print. */
    private const SECTIONS = [
        'info',
        'medical',
        'dental_chart',
        'treatments',
        'payments',
        'prescriptions',
        'visit_notes',
        'appointments',
        'ortho',
        'follow_ups',
        'files',
    ];

    public function print(Request $request, Patient $patient): View
    {
        // Requested sections (csv), whitelisted and re-ordered to the canonical
        // print order; empty selection means "everything".
        $requested = collect(explode(',', (string) $request->query('sections')))
            ->map(fn ($s) => trim($s))
            ->filter()
            ->all();

        $sections = array_values(array_filter(
            self::SECTIONS,
            fn ($s) => in_array($s, $requested, true),
        ));

        if (empty($sections)) {
            $sections = self::SECTIONS;
        }

        // Optional subset of treatment plan ids.
        $planIds = collect(explode(',', (string) $request->query('plans')))
            ->map(fn ($s) => (int) trim($s))
            ->filter()
            ->values()
            ->all();

        $patient->load([
            'assignedDoctor:id,name,specialty',
            'conditions',
            'painHistory',
            'medicalHistories' => fn ($q) => $q->latest(),
            'patientFiles' => fn ($q) => $q->latest(),
            'appointments' => fn ($q) => $q->with('dentist:id,name')
                ->orderByDesc('appointment_date')
                ->orderByRaw('time(appointment_time) desc'),
            'treatmentPlans' => fn ($q) => $q->with([
                'doctor:id,name',
                'treatement_plan_items.service:id,name',
                'notes.author:id,name',
                'payment',
            ])->latest(),
            'payments' => fn ($q) => $q->with('paymentItems')->latest('payments.created_at'),
            'dentalChart.teeth',
            'visitNotes' => fn ($q) => $q->with('doctor:id,name')->latest()->orderByDesc('id'),
            'orthoRecords' => fn ($q) => $q->with([
                'doctor:id,name',
                'visits' => fn ($v) => $v->orderByDesc('visit_date')->orderByDesc('id'),
            ])->latest(),
            'prescriptions' => fn ($q) => $q->with(['doctor:id,name', 'items'])
                ->latest()
                ->orderByDesc('id'),
            'followUps' => fn ($q) => $q->with('dentist:id,name')
                ->orderByDesc('follow_up_date')
                ->orderByRaw('time(follow_up_time) desc'),
        ]);

        $plans = $patient->treatmentPlans;

        if (! empty($planIds)) {
            $plans = $plans->whereIn('id', $planIds)->values();
        }

        return view('print.patient-report', [
            'patient' => $patient,
            'sections' => $sections,
            'plans' => $plans,
            'clinic' => Setting::current(),
        ]);
    }
}
