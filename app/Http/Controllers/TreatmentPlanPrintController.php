<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use App\Models\Treatement_plan;
use Illuminate\Contracts\View\View;

class TreatmentPlanPrintController extends Controller
{
    /**
     * A4 printable treatment plan: patient + plan info, dental chart,
     * per-quadrant treated teeth with services, external services and total.
     * Standalone HTML page with auto-print (replaces DCMIS mPDF download).
     */
    public function print(Treatement_plan $plan): View
    {
        $plan->load(['treatement_plan_items.service:id,name', 'doctor:id,name', 'patient', 'payment']);

        $teethTreatments = [];
        $externalServices = [];

        foreach ($plan->treatement_plan_items as $item) {
            $row = [
                'service_name' => $item->service?->name ?? 'Unknown Service',
                'price' => (float) ($item->services_price ?? 0),
                'final_price' => (float) ($item->final_price ?? $item->services_price ?? 0),
                'note' => is_string($item->note) ? $item->note : '',
            ];

            if (! $item->quadrant || ! $item->tooth_number) {
                $externalServices[] = $row;

                continue;
            }

            $teethTreatments[(string) $item->quadrant][(string) $item->tooth_number][] = $row;
        }

        return view('print.treatment-plan', [
            'plan' => $plan,
            'patient' => $plan->patient,
            'teethTreatments' => $teethTreatments,
            'externalServices' => $externalServices,
            'total' => (float) $plan->treatement_plan_items->sum('final_price'),
            'clinic' => Setting::first(),
        ]);
    }
}
