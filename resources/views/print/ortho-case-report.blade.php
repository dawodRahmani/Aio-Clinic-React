@php
    /** A4 Orthodontic Case Report print — faithful to the VIVAN 4-page form. */
    $clinicName = $clinic?->clinic_name_dari ?: ($clinic?->clinic_name ?: config('app.name'));
    $humanize = fn ($v) => $v ? ucfirst(str_replace('_', ' ', $v)) : '—';

    $extraoral = $record->extraoral ?? [];
    $intraoral = $record->intraoral ?? [];
    $malocclusion = $record->malocclusion ?? [];
    $aids = $record->diagnostic_aids ?? [];
    $dentition = $record->dentition ?? [];

    $permanentUpper = [18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28];
    $permanentLower = [48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38];

    $proc = $vocab['visit_procedures'];
@endphp
<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Orthodontic Case Report — {{ $patient->full_name }}</title>
    <style>
        @page { size: A4; margin: 12mm; }
        * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        html, body {
            margin: 0; padding: 0; background: #e5e7eb;
            font-family: 'Vazirmatn', 'Segoe UI', Tahoma, 'DejaVu Sans', sans-serif;
            color: #111827; font-size: 12px; line-height: 1.55;
        }
        .toolbar {
            position: fixed; top: 12px; left: 50%; transform: translateX(-50%);
            display: flex; gap: 8px; background: #1f2937; padding: 8px 14px;
            border-radius: 999px; box-shadow: 0 6px 18px rgba(0,0,0,.25); z-index: 1000;
        }
        .toolbar button { border: none; border-radius: 999px; padding: 6px 16px; font: inherit; font-weight: 600; cursor: pointer; }
        .toolbar .print-btn { background: #10b981; color: #fff; }
        .toolbar .close-btn { background: transparent; color: #d1d5db; border: 1px solid #4b5563; }
        .page { width: 100%; max-width: 210mm; background: #fff; margin: 64px auto 24px; padding: 12mm; box-shadow: 0 2px 12px rgba(0,0,0,.12); }
        .page + .page { margin-top: 0; }
        h1 { text-align: center; font-size: 18px; margin: 0 0 2px; }
        .sub { text-align: center; color: #6b7280; margin: 0 0 12px; font-size: 13px; }
        h2 { font-size: 13px; border-bottom: 2px solid #10b981; padding-bottom: 3px; margin: 16px 0 8px; color: #065f46; }
        table { width: 100%; border-collapse: collapse; }
        .info td { padding: 3px 6px; vertical-align: top; }
        .info .lbl { color: #6b7280; width: 90px; }
        .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 24px; }
        .row { display: flex; justify-content: space-between; gap: 8px; padding: 3px 0; border-bottom: 1px dotted #d1d5db; }
        .row .k { color: #374151; }
        .row .v { font-weight: 600; }
        .chips span { display: inline-block; border: 1px solid #d1d5db; border-radius: 4px; padding: 2px 8px; margin: 2px; font-size: 11px; }
        .chips .on { background: #d1fae5; border-color: #10b981; color: #065f46; font-weight: 600; }
        .txt { white-space: pre-wrap; border: 1px solid #e5e7eb; border-radius: 6px; padding: 6px 8px; min-height: 28px; }
        .teeth { display: flex; flex-wrap: wrap; gap: 3px; justify-content: center; margin: 4px 0; }
        .teeth span { width: 26px; text-align: center; border: 1px solid #d1d5db; border-radius: 4px; padding: 3px 0; font-size: 10px; }
        .teeth span.on { background: #d1fae5; border-color: #10b981; font-weight: 700; }
        .grid table, .grid th, .grid td { border: 1px solid #cbd5e1; }
        .grid th, .grid td { padding: 3px 4px; font-size: 10px; text-align: center; }
        .grid th { background: #f1f5f9; }
        .sign-box { border: 1px solid #d1d5db; border-radius: 6px; height: 90px; display: flex; align-items: center; justify-content: center; background: #fff; }
        .sign-box img { max-height: 84px; max-width: 100%; }
        .consent { border: 1px solid #e5e7eb; border-radius: 6px; padding: 8px; background: #f9fafb; }
        .consent .fa { direction: rtl; text-align: right; }
        @media print { body { background: #fff; } .toolbar { display: none; } .page { box-shadow: none; margin: 0 auto; page-break-after: always; } }
    </style>
</head>
<body>
    <div class="toolbar">
        <button class="print-btn" onclick="window.print()">🖨 Print</button>
        <button class="close-btn" onclick="window.close()">Close</button>
    </div>

    {{-- ── Page 1 — header, history, extra-oral ── --}}
    <div class="page">
        <h1>{{ $clinicName }}</h1>
        <p class="sub">Orthodontic Case Report — گزارش ارتودنسی</p>

        <table class="info">
            <tr>
                <td class="lbl">Full Name</td><td><strong>{{ $patient->full_name }} {{ $patient->surname }}</strong></td>
                <td class="lbl">File No</td><td>{{ $record->file_no ?? $patient->patient_code }}</td>
            </tr>
            <tr>
                <td class="lbl">Age</td><td>{{ $patient->age ?? '—' }}</td>
                <td class="lbl">Sex</td><td>{{ $patient->sex === 'F' ? 'Female' : 'Male' }}</td>
            </tr>
            <tr>
                <td class="lbl">Phone</td><td>{{ $patient->phone ?? '—' }}</td>
                <td class="lbl">Doctor</td><td>{{ $record->doctor->name ?? '—' }}</td>
            </tr>
            <tr>
                <td class="lbl">Address</td><td colspan="3">{{ $patient->address ?? '—' }}</td>
            </tr>
        </table>

        <h2>Chief Complaint</h2>
        <div class="txt">{{ $record->chief_complaint ?? '' }}</div>
        <h2>Medical History</h2>
        <div class="txt">{{ $record->medical_history ?? '' }}</div>
        <h2>Dental History</h2>
        <div class="txt">{{ $record->dental_history ?? '' }}</div>

        <h2>Extra-oral / Functional Examination</h2>
        <div class="grid2">
            @foreach ($vocab['extraoral'] as $key => $options)
                <div class="row">
                    <span class="k">{{ $humanize($key) }}</span>
                    <span class="v">{{ $humanize($extraoral[$key] ?? null) }}</span>
                </div>
            @endforeach
        </div>
    </div>

    {{-- ── Page 2 — intra-oral, malocclusion, dentition ── --}}
    <div class="page">
        <h2>Intra-oral Examination</h2>
        <div class="grid2">
            @foreach ($vocab['intraoral'] as $key)
                <div class="row">
                    <span class="k">{{ $humanize($key) }}</span>
                    <span class="v">{{ $intraoral[$key] ?? '—' }}</span>
                </div>
            @endforeach
        </div>

        <h2>Detail of Malocclusion</h2>
        <div class="chips">
            @foreach ($vocab['malocclusion'] as $key)
                <span class="{{ !empty($malocclusion[$key]) ? 'on' : '' }}">{{ $humanize($key) }}</span>
            @endforeach
        </div>

        <h2>Dentition</h2>
        <div class="teeth">
            @foreach ($permanentUpper as $fdi)
                <span class="{{ !empty($dentition[$fdi]) ? 'on' : '' }}">{{ $fdi }}</span>
            @endforeach
        </div>
        <div class="teeth">
            @foreach ($permanentLower as $fdi)
                <span class="{{ !empty($dentition[$fdi]) ? 'on' : '' }}">{{ $fdi }}</span>
            @endforeach
        </div>
    </div>

    {{-- ── Page 3 — aids, diagnosis, consent ── --}}
    <div class="page">
        <h2>Diagnostic Aids</h2>
        <div class="chips">
            @foreach ($vocab['diagnostic_aids'] as $key)
                <span class="{{ !empty($aids[$key]) ? 'on' : '' }}">{{ $humanize($key) }}</span>
            @endforeach
        </div>

        <h2>Diagnosis</h2>
        <div class="txt">{{ $record->diagnosis ?? '' }}</div>
        <h2>Treatment Objective</h2>
        <div class="txt">{{ $record->treatment_objective ?? '' }}</div>
        <h2>Treatment Plan</h2>
        <div class="txt">{{ $record->treatment_plan ?? '' }}</div>

        <h2>Consent</h2>
        <div class="consent">
            <p>I consent to the treatment plan described above by the Orthodontist and have been
               notified of the possible side effects and complications of the above treatment.</p>
            <p class="fa">من با پلان تداوی طرح شده از طرف داکتر معالج موافق هستم و از اختلاطات و عوارض جانبی
               احتمالی آن آگاه می‌باشم.</p>
            <p style="color:#6b7280">Consent date: {{ optional($record->consent_date)->format('Y-m-d') ?? '—' }}
               @if ($record->consented) &nbsp;·&nbsp; <strong style="color:#065f46">Accepted ✓</strong> @endif
            </p>
        </div>

        <table style="margin-top:14px">
            <tr>
                <td style="width:50%;padding-right:8px">
                    <div class="sign-box">
                        @if ($record->doctor_signature)
                            <img src="{{ $record->doctor_signature }}" alt="Doctor signature">
                        @endif
                    </div>
                    <p style="text-align:center;color:#6b7280">Dr. Sign</p>
                </td>
                <td style="width:50%;padding-left:8px">
                    <div class="sign-box">
                        @if ($record->patient_signature)
                            <img src="{{ $record->patient_signature }}" alt="Patient signature">
                        @endif
                    </div>
                    <p style="text-align:center;color:#6b7280">Patient Sign</p>
                </td>
            </tr>
        </table>
    </div>

    {{-- ── Page 4 — per-visit procedure grid ── --}}
    <div class="page">
        <h2>Treatment Procedures in Each Visit</h2>
        @if ($record->visits->isEmpty())
            <p style="color:#6b7280">No visits recorded.</p>
        @else
            <div class="grid">
                <table>
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Arch</th>
                            @foreach ($proc as $p)<th>{{ $humanize($p) }}</th>@endforeach
                            <th>Complications</th>
                            <th>Comments</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($record->visits as $visit)
                            @php $u = $visit->upper ?? []; $l = $visit->lower ?? []; @endphp
                            <tr>
                                <td rowspan="2">{{ optional($visit->visit_date)->format('Y-m-d') }}</td>
                                <td><strong>MAX</strong></td>
                                @foreach ($proc as $p)<td>{{ $u[$p] ?? '' }}</td>@endforeach
                                <td rowspan="2">{{ $visit->complications }}</td>
                                <td rowspan="2">{{ $visit->comments }}</td>
                            </tr>
                            <tr>
                                <td><strong>MAND</strong></td>
                                @foreach ($proc as $p)<td>{{ $l[$p] ?? '' }}</td>@endforeach
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>
        @endif
    </div>

    <script>window.addEventListener('load', () => setTimeout(() => window.print(), 400));</script>
</body>
</html>
