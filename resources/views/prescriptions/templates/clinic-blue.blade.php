@php
    /** Ported from DCMIS prescriptions/templates/clinic-blue.blade.php.
     *  Resolve template values, falling back to clinic Settings then defaults. */
    $accent = $template?->accent_color ?? '#1e3a8a';
    $accentLight = $template?->accent_light ?? '#3b82f6';

    $clinicName = $template?->clinic_name ?: ($clinic?->clinic_name_dari ?: ($clinic?->clinic_name ?? ''));
    $doctorName = $template?->doctor_name ?: ($clinic?->doctor_name_dari ?: ($prescription->doctor->name ?? ''));
    $headerText = $template?->header_text ?: ($clinic?->header_text ?? 'هوالشافی');

    $tplSpecialty = is_array($template?->specialty_lines) ? array_filter($template->specialty_lines) : [];
    $specialtyLines = count($tplSpecialty) ? $tplSpecialty : (is_array($clinic?->specialty_lines) ? $clinic->specialty_lines : []);

    $tplPhones = is_array($template?->phones) ? array_filter($template->phones, fn ($p) => trim((string)($p['number'] ?? '')) !== '') : [];
    $phones = count($tplPhones) ? array_values($tplPhones) : (is_array($clinic?->phones) ? $clinic->phones : []);

    $address = $template?->address ?: ($clinic?->clinic_address ?? '');
    $footerNote = $template?->footer_note ?: ($clinic?->footer_note ?? '');
    $signatureLabel = $template?->signature_label ?: 'امضاء داکتر:';

    $logoPosition = $template?->logo_position ?: 'both';

    $logo = $template?->logo_path ? \Illuminate\Support\Facades\Storage::url($template->logo_path)
        : ($clinic?->logo_path ? \Illuminate\Support\Facades\Storage::url($clinic->logo_path) : null);
    $sehatLogo = $template?->sehat_logo_path ? \Illuminate\Support\Facades\Storage::url($template->sehat_logo_path)
        : ($clinic?->sehat_logo_path ? \Illuminate\Support\Facades\Storage::url($clinic->sehat_logo_path) : null);

    $headerImage = $template?->header_image_path ? \Illuminate\Support\Facades\Storage::url($template->header_image_path) : null;
    $footerImage = $template?->footer_image_path ? \Illuminate\Support\Facades\Storage::url($template->footer_image_path) : null;

    $showDefaultHeader = $template ? (bool) $template->show_default_header : true;
    $showDefaultFooter = $template ? (bool) $template->show_default_footer : true;

    $paperSize = $template?->paper_size ?: 'A4';
    $isA5 = $paperSize === 'A5';
    $paperMin = $isA5 ? '210mm' : '297mm';
    $sidebarWidth = $isA5 ? '140px' : '200px';

    $person = $prescription->person;
    $vitals = is_array($prescription->vitals) ? $prescription->vitals : [];
    $symptoms = is_array($prescription->symptoms) ? $prescription->symptoms : [];
    $labFindings = is_array($prescription->lab_findings) ? $prescription->lab_findings : [];
    $diagnoses = is_array($prescription->diagnoses) ? $prescription->diagnoses : [];
    $dateDisplay = \App\Support\ShamsiDate::format(
        $prescription->date?->format('Y-m-d'),
        $clinic?->calendar_type ?? 'AD'
    );
@endphp

<div dir="ltr" style="padding:10mm 12mm; color:#1f2937; font-size:12px; font-family:'Vazirmatn','Segoe UI',Tahoma,sans-serif; display:flex; flex-direction:column; min-height:{{ $paperMin }};">

    {{-- ── HEADER ──────────────────────────────────────── --}}
    @if ($showDefaultHeader)
        <header style="text-align:center;">
            @if ($headerText)
                <div style="font-size:11px; color:{{ $accent }}; font-weight:700; letter-spacing:.04em;">{{ $headerText }}</div>
            @endif
            <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin-top:4px;">
                <div style="width:62px; text-align:center;">
                    @if (in_array($logoPosition, ['left', 'both'], true) && $logo)
                        <img src="{{ $logo }}" alt="clinic" style="max-height:62px; max-width:62px; object-fit:contain;">
                    @endif
                </div>
                <div style="flex:1; min-width:0;">
                    <div style="font-size:22px; font-weight:900; color:{{ $accent }}; line-height:1.2;">{{ $clinicName }}</div>
                    <div style="font-size:14px; color:#0f172a; font-weight:700; margin-top:2px;">{{ $doctorName }}</div>
                    @foreach ($specialtyLines as $i => $line)
                        <div style="font-size:{{ $i === 0 ? '11px' : '10px' }}; color:#475569; margin-top:1px;">{{ $line }}</div>
                    @endforeach
                </div>
                <div style="width:62px; text-align:center;">
                    @if (in_array($logoPosition, ['right', 'both'], true))
                        @if ($logoPosition === 'right' && $logo)
                            <img src="{{ $logo }}" alt="clinic" style="max-height:62px; max-width:62px; object-fit:contain;">
                        @elseif ($sehatLogo)
                            <img src="{{ $sehatLogo }}" alt="sehat" style="max-height:62px; max-width:62px; object-fit:contain;">
                        @endif
                    @endif
                </div>
            </div>
            <div style="height:2px; background:{{ $accent }}; margin-top:8px; border-radius:1px;"></div>
        </header>
    @elseif ($headerImage)
        <header>
            <img src="{{ $headerImage }}" alt="header" style="display:block; width:100%; max-height:120px; object-fit:contain;">
        </header>
    @endif

    {{-- ── PATIENT STRIP ───────────────────────────────── --}}
    <section style="display:flex; align-items:end; gap:10px; flex-wrap:wrap; row-gap:4px; padding:8px 0 6px; border-bottom:1px solid #cbd5e1; font-size:11px;">
        <div style="flex:2; min-width:140px;">
            <span style="color:{{ $accent }}; font-weight:700;">Patient Name:</span>
            <span style="font-weight:700; color:#0f172a; padding-right:6px;">{{ $person->name }}</span>
        </div>
        <div>
            <span style="color:{{ $accent }}; font-weight:700;">Sex:</span>
            <span style="font-weight:700; color:#0f172a;">{{ $person->sex ?? '—' }}</span>
        </div>
        <div>
            <span style="color:{{ $accent }}; font-weight:700;">Age:</span>
            <span style="font-weight:700; color:#0f172a;">{{ $person->age ?? '—' }}</span>
        </div>
        <div style="white-space:nowrap;">
            <span style="color:{{ $accent }}; font-weight:700;">Date:</span>
            <span style="font-weight:700; color:#0f172a;" dir="ltr">{{ $dateDisplay }}</span>
        </div>
        <div>
            <span style="color:{{ $accent }}; font-weight:700;">Rx#:</span>
            <span style="font-weight:700; color:#0f172a;" dir="ltr">{{ $prescription->prescription_number }}</span>
        </div>
    </section>

    {{-- ── BODY: sidebar + Rx ──────────────────────────── --}}
    <div style="display:grid; grid-template-columns:{{ $sidebarWidth }} 1fr; gap:12px; padding-top:10px; flex:1;">

        <aside style="padding-right:10px; border-right:1px solid #cbd5e1; font-size:11px;">

            {{-- Symptoms & Signs — always shown; blank lines when empty --}}
            <div style="margin-bottom:10px;">
                <div style="font-weight:800; color:{{ $accent }}; border-bottom:1.5px solid {{ $accent }}; padding-bottom:2px; margin-bottom:4px;">Symptoms &amp; Signs</div>
                @if (count($symptoms))
                    <ul style="margin:0; padding:0; list-style:none; font-size:10.5px;">
                        @foreach ($symptoms as $s)
                            <li style="display:flex; gap:4px; margin-bottom:2px;"><span style="color:{{ $accentLight }};">•</span><span>{{ $s }}</span></li>
                        @endforeach
                    </ul>
                @else
                    @for ($i = 0; $i < 3; $i++)
                        <div style="border-bottom:0.5px solid #cbd5e1; height:13px; margin-bottom:4px;"></div>
                    @endfor
                @endif
            </div>

            {{-- Lab Findings — only when present --}}
            @if (count($labFindings))
                <div style="margin-bottom:10px;">
                    <div style="font-weight:800; color:{{ $accent }}; border-bottom:1.5px solid {{ $accent }}; padding-bottom:2px; margin-bottom:4px;">Laboratory Findings</div>
                    <ul style="margin:0; padding:0; list-style:none; font-size:10.5px;">
                        @foreach ($labFindings as $l)
                            <li style="display:flex; gap:4px; margin-bottom:2px;"><span style="color:{{ $accentLight }};">•</span><span>{{ $l }}</span></li>
                        @endforeach
                    </ul>
                </div>
            @endif

            {{-- Vital Signs — always shown; underline rows act as blank fields --}}
            <div style="margin-bottom:10px;">
                <div style="font-weight:800; color:{{ $accent }}; border-bottom:1.5px solid {{ $accent }}; padding-bottom:2px; margin-bottom:4px;">Vital Signs</div>
                @foreach (['bp' => 'BP', 'pr' => 'PR', 'temp' => 'Temp', 'spo2' => 'SpO2', 'rr' => 'RR'] as $k => $label)
                    <div style="display:flex; align-items:center; gap:4px; font-size:10.5px; margin-bottom:3px;">
                        <span style="color:#475569; font-weight:700; width:38px; flex-shrink:0;">{{ $label }}</span>
                        <span style="flex:1; border-bottom:0.5px solid #cbd5e1; min-height:13px; font-weight:700; padding-bottom:1px;">{{ $vitals[$k] ?? '' }}</span>
                    </div>
                @endforeach
            </div>

            {{-- Diagnosis — always shown; blank lines when empty --}}
            <div>
                <div style="font-weight:800; color:{{ $accent }}; border-bottom:1.5px solid {{ $accent }}; padding-bottom:2px; margin-bottom:4px;">Diagnosis / Impressions</div>
                @if (count($diagnoses))
                    <ul style="margin:0; padding:0; list-style:none; font-size:10.5px;">
                        @foreach ($diagnoses as $dx)
                            <li style="display:flex; gap:4px; margin-bottom:2px;"><span style="color:{{ $accentLight }};">•</span><span>{{ $dx }}</span></li>
                        @endforeach
                    </ul>
                @else
                    @for ($i = 0; $i < 3; $i++)
                        <div style="border-bottom:0.5px solid #cbd5e1; height:13px; margin-bottom:4px;"></div>
                    @endfor
                @endif
            </div>
        </aside>

        <main style="font-size:12px;">
            <div style="display:flex; align-items:baseline; gap:6px;">
                <span style="font-family:'Times New Roman',serif; font-style:italic; font-weight:900; font-size:32px; color:{{ $accent }}; line-height:1;">R<sub style="font-size:18px;">x</sub></span>
            </div>

            <ol style="list-style:none; padding:0; margin:8px 0 0; display:flex; flex-direction:column; gap:7px;">
                @foreach ($prescription->items as $idx => $item)
                    <li style="display:flex; align-items:start; gap:7px;">
                        <span style="width:18px; height:18px; border-radius:50%; background:{{ $accent }}; color:#fff; display:flex; align-items:center; justify-content:center; font-size:9px; font-weight:700; flex-shrink:0; margin-top:1px;">{{ $idx + 1 }}</span>
                        <div style="flex:1; font-size:11px;">
                            <div style="font-weight:700; color:#1a1a1a;">
                                {{ $item->medicine_name }}
                                @if ($item->strength)
                                    <span style="font-weight:400; color:#555; margin-left:5px;">{{ $item->strength }}</span>
                                @endif
                                @if ($item->form)
                                    <span style="font-size:9px; color:#888; margin-left:3px;">({{ $item->form }})</span>
                                @endif
                            </div>
                            <div style="color:#444; font-size:10px; margin-top:1px;" dir="ltr">
                                {{ $item->dosage }} — {{ $item->frequency }} — {{ $item->duration }}
                                @if ($item->note) <span style="color:#666; margin-left:5px;">({{ $item->note }})</span> @endif
                            </div>
                        </div>
                    </li>
                @endforeach
            </ol>

            @if ($prescription->instructions)
                <div style="margin-top:10px; padding:6px 8px; background:#fffbeb; border-left:3px solid {{ $accentLight }}; border-radius:3px; font-size:10px; color:#78350f;">
                    <strong>Advice:</strong> {{ $prescription->instructions }}
                </div>
            @endif
        </main>
    </div>

    {{-- ── FOOTER ──────────────────────────────────────── --}}
    @if ($showDefaultFooter)
        <footer style="margin-top:auto; padding-top:14px;">
            <div style="display:flex; align-items:end; gap:8px; border-bottom:1.5px solid {{ $accent }}; padding-bottom:4px; margin-bottom:8px;">
                <span style="font-weight:700; color:#0f172a; font-size:11px;">{{ $signatureLabel }}</span>
                <span style="flex:1; border-bottom:1px solid #94a3b8; height:24px;"></span>
            </div>

            @if (count($phones) || $address)
                <div style="display:flex; align-items:start; justify-content:space-between; gap:10px; font-size:10.5px; color:{{ $accent }};">
                    <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                        @foreach ($phones as $phone)
                            <span style="display:inline-flex; align-items:center; gap:4px;" dir="ltr">
                                @if (($phone['type'] ?? 'phone') === 'whatsapp')
                                    <svg style="width:14px;height:14px;color:#10b981;" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2c-5.5 0-9.96 4.46-9.96 9.96 0 1.75.46 3.46 1.32 4.97L2 22l5.25-1.38c1.46.8 3.1 1.22 4.79 1.22 5.5 0 9.96-4.46 9.96-9.96S17.54 2 12.04 2zm0 18.16c-1.5 0-2.97-.4-4.24-1.16l-.3-.18-3.12.82.83-3.04-.2-.32a8.16 8.16 0 1 1 7.03 3.88zM16.5 14.4c-.25-.13-1.47-.72-1.7-.8-.23-.08-.4-.13-.56.13-.17.25-.65.8-.8.97-.15.17-.3.18-.55.06-.25-.12-1.05-.4-2-1.23-.74-.66-1.24-1.48-1.38-1.73-.15-.25-.02-.38.11-.5.11-.11.25-.3.38-.45.13-.15.17-.25.25-.42.08-.17.04-.32-.02-.44-.06-.13-.56-1.35-.77-1.85-.2-.49-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.32-.23.25-.86.84-.86 2.04 0 1.2.88 2.37 1 2.53.12.17 1.7 2.6 4.13 3.65.58.25 1.03.4 1.38.51.58.18 1.1.16 1.52.1.46-.07 1.47-.6 1.68-1.18.2-.58.2-1.07.14-1.18-.06-.1-.22-.16-.47-.28z"/></svg>
                                @else
                                    <svg style="width:14px;height:14px;color:{{ $accentLight }};" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.37 1.9.72 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.35 1.85.6 2.81.72A2 2 0 0 1 22 16.92z"/></svg>
                                @endif
                                <span>{{ $phone['number'] }}</span>
                            </span>
                        @endforeach
                    </div>
                    @if ($address)
                        <span style="display:inline-flex; align-items:start; gap:4px; max-width:60%; text-align:end;">
                            <svg style="width:14px;height:14px;color:{{ $accentLight }}; flex-shrink:0; margin-top:1px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                            <span><strong>آدرس:</strong> {{ $address }}</span>
                        </span>
                    @endif
                </div>
            @endif

            @if ($footerNote)
                <div style="margin-top:6px; text-align:center; font-size:9.5px; color:#dc2626;">{{ $footerNote }}</div>
            @endif
        </footer>
    @elseif ($footerImage)
        <footer style="margin-top:auto; padding-top:10px;">
            <img src="{{ $footerImage }}" alt="footer" style="display:block; width:100%; max-height:120px; object-fit:contain;">
        </footer>
    @endif
</div>
