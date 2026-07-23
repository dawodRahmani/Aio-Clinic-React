<?php

namespace App\Http\Controllers;

use App\Models\OrthoRecord;
use App\Models\Setting;
use Illuminate\Contracts\View\View;

class OrthoCaseReportPrintController extends Controller
{
    /**
     * A4 printable Orthodontic Case Report reproducing the 4-page VIVAN form:
     * header + history, extra-oral / intra-oral exam, malocclusion, dentition,
     * diagnostic aids, diagnosis + treatment plan, consent with the captured
     * drawn signatures, and the per-visit procedure grid. Auto-print HTML page.
     */
    public function print(OrthoRecord $orthoRecord): View
    {
        $orthoRecord->load([
            'patient',
            'doctor:id,name',
            'visits' => fn ($q) => $q->orderBy('visit_date')->orderBy('id'),
        ]);

        return view('print.ortho-case-report', [
            'record' => $orthoRecord,
            'patient' => $orthoRecord->patient,
            'clinic' => Setting::first(),
            'vocab' => config('ortho'),
        ]);
    }
}
