@php
    /** Ported from DCMIS prescriptions/templates/clinic-compact.blade.php. */
    $accent = $template?->accent_color ?? '#1a2e24';
    $headerText = $template?->header_text ?? 'هوالشافی';
    $signatureLabel = $template?->signature_label ?? 'امضاء داکتر:';
    $logo = $template?->logo_path ? \Illuminate\Support\Facades\Storage::url($template->logo_path) : null;
    $vitals = is_array($prescription->vitals) ? $prescription->vitals : [];
    $diagnoses = is_array($prescription->diagnoses) ? $prescription->diagnoses : [];
    $person = $prescription->person;
@endphp

<style>
    .cc-wrap { padding: 8mm 8mm; font-size: 11px; min-height: 210mm; display: flex; flex-direction: column; }
    .cc-head { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid {{ $accent }}; padding-bottom: 6px; }
    .cc-head img { max-height: 40px; }
    .cc-head h1 { margin: 0; color: {{ $accent }}; font-size: 16px; flex: 1; text-align: center; font-weight: 800; }
    .cc-meta { display: flex; justify-content: space-between; margin-top: 6px; background: #f1f5f9; padding: 5px 8px; border-radius: 4px; font-size: 10px; }
    .cc-patient { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4px 8px; margin-top: 6px; font-size: 11px; }
    .cc-patient .k { color: #64748b; font-weight: 600; font-size: 10px; }
    .cc-patient .v { font-weight: 700; color: #0f172a; }
    table.cc-items { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 11px; }
    table.cc-items th { background: {{ $accent }}; color: #fff; padding: 4px 6px; text-align: start; font-size: 10px; }
    table.cc-items td { border-bottom: 1px solid #e2e8f0; padding: 5px 6px; vertical-align: top; }
    .cc-foot { margin-top: auto; padding-top: 12px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; font-size: 10px; color: #475569; }
    .cc-sig .line { width: 130px; border-top: 1px solid #334155; margin: 24px auto 2px; }
</style>

<div class="cc-wrap" dir="rtl">
    <div class="cc-head">
        @if ($logo)
            <img src="{{ $logo }}" alt="logo">
        @else
            <div style="width:40px"></div>
        @endif
        <h1>{{ $headerText }}</h1>
        <div style="width:40px"></div>
    </div>

    <div class="cc-meta">
        <span>دکتور: <strong>{{ $prescription->doctor->name ?? '' }}</strong></span>
        <span>تاریخ: <strong>{{ $prescription->date?->format('Y-m-d') }}</strong></span>
    </div>

    <div class="cc-patient">
        <div><div class="k">نام بیمار</div><div class="v">{{ $person->name }}</div></div>
        <div><div class="k">سن / جنس</div><div class="v">{{ $person->age }} / {{ $person->sex }}</div></div>
        <div>
            <div class="k">{{ $person->is_walk_in ? 'نوع' : 'کود' }}</div>
            <div class="v">{{ $person->is_walk_in ? 'بیمار مراجعه‌ای' : $person->code }}</div>
        </div>
    </div>

    @if (! empty($diagnoses))
        <div style="margin-top:4px; font-size:10px;"><strong>تشخیص:</strong> {{ implode('، ', $diagnoses) }}</div>
    @endif

    @if (! empty(array_filter($vitals)))
        <div style="margin-top:4px; font-size:10px;">
            @foreach (['pulse' => 'نبض', 'bp' => 'BP', 'temp' => 'T', 'weight' => 'W', 'height' => 'H'] as $k => $lbl)
                @if (! empty($vitals[$k]))
                    <span style="margin-inline-end:8px;"><strong>{{ $lbl }}:</strong> {{ $vitals[$k] }}</span>
                @endif
            @endforeach
        </div>
    @endif

    <table class="cc-items">
        <thead>
            <tr>
                <th>دارو</th>
                <th>دوز</th>
                <th>استعمال</th>
                <th>مدت</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($prescription->items as $item)
                <tr>
                    <td><strong>{{ $item->medicine_name }}</strong> @if ($item->form) <span style="color:#64748b">({{ $item->form }})</span> @endif</td>
                    <td>{{ $item->strength }} {{ $item->dosage }}</td>
                    <td>{{ $item->frequency }}</td>
                    <td>{{ $item->duration }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    @if ($prescription->instructions)
        <div style="margin-top:6px; font-size:10px; background:#fffbeb; padding:4px 6px; border-right:3px solid {{ $accent }}; border-radius:3px;">
            <strong>توصیه:</strong> {{ $prescription->instructions }}
        </div>
    @endif

    <div class="cc-foot">
        <span style="font-weight:700; color:{{ $accent }};">{{ $prescription->prescription_number }}</span>
        <div class="cc-sig">
            <div class="line"></div>
            <span>{{ $signatureLabel }}</span>
        </div>
    </div>
</div>
