@php
    /** A4 treatment plan print (ported from DCMIS livewire/treatment-plan-pdf). */
    $currency = $clinic->currency ?? 'AFG';
    $quadrantNames = [
        'Q1' => 'بالا راست',
        'Q2' => 'بالا چپ',
        'Q4' => 'پایین راست',
        'Q3' => 'پایین چپ',
    ];
    $statusLabels = [
        'pending' => 'در انتظار',
        'in_progress' => 'در جریان',
        'completed' => 'تکمیل شده',
        'cancelled' => 'لغو شده',
    ];
@endphp
<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>پلان تداوی #{{ $plan->id }} — {{ $patient->full_name }}</title>
    <style>
        @page {
            size: A4;
            margin: 12mm;
        }

        * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
        }

        html, body {
            margin: 0;
            padding: 0;
            background: #e5e7eb;
            font-family: 'Vazirmatn', 'Segoe UI', Tahoma, 'DejaVu Sans', sans-serif;
            color: #111827;
            font-size: 12px;
            line-height: 1.6;
        }

        .toolbar {
            position: fixed;
            top: 12px;
            inset-inline-start: 50%;
            transform: translateX(50%);
            display: flex;
            gap: 8px;
            background: #1f2937;
            padding: 8px 14px;
            border-radius: 999px;
            box-shadow: 0 6px 18px rgba(0, 0, 0, .25);
            z-index: 1000;
        }
        .toolbar button {
            border: none;
            border-radius: 999px;
            padding: 6px 16px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            font-family: inherit;
        }
        .toolbar .print-btn { background: #10b981; color: #fff; }
        .toolbar .close-btn { background: transparent; color: #d1d5db; border: 1px solid #4b5563; }

        .page {
            width: 100%;
            max-width: 210mm;
            background: #fff;
            margin: 64px auto 24px;
            padding: 12mm;
            box-shadow: 0 8px 30px rgba(0, 0, 0, .15);
        }

        .page-header {
            background: #2563eb;
            color: #fff;
            padding: 12px 16px;
            border-radius: 6px;
            margin-bottom: 14px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
        }
        .page-header .h-title { font-size: 17px; font-weight: 800; }
        .page-header .h-clinic { font-size: 11px; opacity: .9; text-align: end; }

        .info-card {
            border: 1px solid #e5e7eb;
            border-radius: 6px;
            padding: 10px 12px;
            margin-bottom: 14px;
        }
        .info-row { display: flex; flex-wrap: wrap; gap: 6px 24px; }
        .info-item { display: flex; gap: 6px; align-items: baseline; }
        .info-item .k { font-size: 11px; color: #6b7280; }
        .info-item .v { font-size: 12px; font-weight: 700; }
        .num { font-family: 'Courier New', monospace; direction: ltr; unicode-bidi: embed; }

        .status-badge {
            display: inline-block;
            padding: 2px 8px;
            font-size: 10px;
            font-weight: 700;
            border-radius: 4px;
        }
        .status-completed { background: #dcfce7; color: #166534; }
        .status-in_progress { background: #dbeafe; color: #1e40af; }
        .status-pending { background: #fef3c7; color: #92400e; }
        .status-cancelled { background: #fee2e2; color: #991b1b; }

        .desc {
            margin-top: 8px;
            padding-top: 8px;
            border-top: 1px solid #e5e7eb;
            font-size: 11px;
        }
        .desc .k { color: #6b7280; font-size: 10px; }

        /* Dental chart */
        .chart-card {
            border: 1px solid #e5e7eb;
            border-radius: 6px;
            padding: 12px;
            margin-bottom: 14px;
        }
        .chart-title { font-size: 14px; font-weight: 800; margin: 0 0 8px; }
        .dental-svg {
            width: 100%;
            height: auto;
            max-width: 480px;
            margin: 0 auto;
            display: block;
            direction: ltr;
        }

        /* Summary */
        .summary-card {
            border: 1px solid #e5e7eb;
            border-radius: 6px;
            padding: 12px;
        }
        .quad-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
        .quad-cell {
            border: 1px solid #e5e7eb;
            border-radius: 4px;
            padding: 8px;
            vertical-align: top;
        }
        .quad-cell h3 { font-size: 11px; font-weight: 700; margin: 0 0 6px; }
        .tooth-block { margin-bottom: 5px; font-size: 10px; }
        .tooth-block .t { font-weight: 700; color: #374151; }
        .tooth-block .svc { color: #6b7280; margin-inline-start: 6px; display: flex; justify-content: space-between; gap: 6px; }

        .external { margin-top: 10px; padding-top: 8px; border-top: 1px solid #e5e7eb; }
        .external h3 { font-size: 11px; font-weight: 700; margin: 0 0 6px; }
        .ext-item {
            border: 1px solid #e5e7eb;
            border-radius: 4px;
            padding: 6px 8px;
            margin-bottom: 4px;
            font-size: 10px;
            display: flex;
            justify-content: space-between;
            gap: 8px;
        }
        .ext-item .n { color: #6b7280; font-size: 9px; }

        .total-row {
            margin-top: 12px;
            border-top: 2px solid #111827;
            padding-top: 8px;
            display: flex;
            justify-content: space-between;
            font-size: 14px;
            font-weight: 800;
        }

        .footer { margin-top: 16px; text-align: center; font-size: 10px; color: #6b7280; }

        @media print {
            html, body { background: #fff; }
            .toolbar { display: none !important; }
            .page {
                max-width: none;
                margin: 0;
                padding: 0;
                box-shadow: none;
            }
        }
    </style>
</head>
<body>
    <div class="toolbar">
        <button class="print-btn" onclick="window.print()">🖨 چاپ پلان تداوی</button>
        <button class="close-btn" onclick="window.close()">✕</button>
    </div>

    <div class="page">
        {{-- Header --}}
        <div class="page-header">
            <div class="h-title">پلان تداوی</div>
            <div class="h-clinic">
                {{ $clinic->clinic_name_dari ?? $clinic->clinic_name ?? config('app.name') }}
                @if($clinic?->phone_number)
                    <br>تلفون: {{ $clinic->phone_number }}
                @endif
            </div>
        </div>

        {{-- Patient + plan info --}}
        <div class="info-card">
            <div class="info-row">
                <div class="info-item"><span class="k">مریض:</span><span class="v">{{ $patient->full_name }}</span></div>
                <div class="info-item"><span class="k">کد مریض:</span><span class="v">{{ $patient->patient_code }}</span></div>
                <div class="info-item"><span class="k">شماره پلان:</span><span class="v num">#{{ $plan->id }}</span></div>
                <div class="info-item">
                    <span class="k">حالت:</span>
                    <span class="status-badge status-{{ $plan->status ?? 'pending' }}">{{ $statusLabels[$plan->status] ?? $plan->status }}</span>
                </div>
                <div class="info-item"><span class="k">داکتر:</span><span class="v">{{ $plan->doctor?->name ?? '—' }}</span></div>
                <div class="info-item">
                    <span class="k">تاریخ:</span>
                    <span class="v num">{{ $plan->start_date?->format('Y-m-d') }} — {{ $plan->end_date?->format('Y-m-d') }}</span>
                </div>
            </div>
            @if($plan->description)
                <div class="desc">
                    <div class="k">شرح پلان</div>
                    <div>{{ $plan->description }}</div>
                </div>
            @endif
        </div>

        {{-- Dental chart (FDI quadrants, adult teeth 1-8) --}}
        <div class="chart-card">
            <h2 class="chart-title">چارت دندان — پلان تداوی</h2>
            <svg class="dental-svg" viewBox="0 0 600 290" xmlns="http://www.w3.org/2000/svg">
                <text x="300" y="25" text-anchor="middle" font-size="14" font-weight="bold" fill="#374151">فک بالا</text>

                {{-- Upper Right (Q1): teeth 8→1 --}}
                <text x="150" y="50" text-anchor="middle" font-size="10" fill="#6b7280">راست (Q1)</text>
                @for($tooth = 8; $tooth >= 1; $tooth--)
                    @php
                        $x = 50 + (8 - $tooth) * 25;
                        $y = 60;
                        $treated = isset($teethTreatments['Q1'][(string) $tooth]);
                    @endphp
                    <rect x="{{ $x }}" y="{{ $y }}" width="20" height="25"
                          fill="{{ $treated ? '#fef2f2' : 'white' }}"
                          stroke="{{ $treated ? '#ef4444' : '#d1d5db' }}"
                          stroke-width="1" rx="3"/>
                    <text x="{{ $x + 10 }}" y="{{ $y + 16 }}" text-anchor="middle" font-size="9"
                          fill="{{ $treated ? '#dc2626' : '#6b7280' }}" font-weight="{{ $treated ? 'bold' : 'normal' }}">{{ $tooth }}</text>
                @endfor

                {{-- Upper Left (Q2): teeth 1→8 --}}
                <text x="450" y="50" text-anchor="middle" font-size="10" fill="#6b7280">چپ (Q2)</text>
                @for($tooth = 1; $tooth <= 8; $tooth++)
                    @php
                        $x = 350 + ($tooth - 1) * 25;
                        $y = 60;
                        $treated = isset($teethTreatments['Q2'][(string) $tooth]);
                    @endphp
                    <rect x="{{ $x }}" y="{{ $y }}" width="20" height="25"
                          fill="{{ $treated ? '#fef2f2' : 'white' }}"
                          stroke="{{ $treated ? '#ef4444' : '#d1d5db' }}"
                          stroke-width="1" rx="3"/>
                    <text x="{{ $x + 10 }}" y="{{ $y + 16 }}" text-anchor="middle" font-size="9"
                          fill="{{ $treated ? '#dc2626' : '#6b7280' }}" font-weight="{{ $treated ? 'bold' : 'normal' }}">{{ $tooth }}</text>
                @endfor

                <text x="300" y="140" text-anchor="middle" font-size="14" font-weight="bold" fill="#374151">فک پایین</text>

                {{-- Lower Right (Q4): teeth 8→1 --}}
                <text x="150" y="165" text-anchor="middle" font-size="10" fill="#6b7280">راست (Q4)</text>
                @for($tooth = 8; $tooth >= 1; $tooth--)
                    @php
                        $x = 50 + (8 - $tooth) * 25;
                        $y = 175;
                        $treated = isset($teethTreatments['Q4'][(string) $tooth]);
                    @endphp
                    <rect x="{{ $x }}" y="{{ $y }}" width="20" height="25"
                          fill="{{ $treated ? '#fef2f2' : 'white' }}"
                          stroke="{{ $treated ? '#ef4444' : '#d1d5db' }}"
                          stroke-width="1" rx="3"/>
                    <text x="{{ $x + 10 }}" y="{{ $y + 16 }}" text-anchor="middle" font-size="9"
                          fill="{{ $treated ? '#dc2626' : '#6b7280' }}" font-weight="{{ $treated ? 'bold' : 'normal' }}">{{ $tooth }}</text>
                @endfor

                {{-- Lower Left (Q3): teeth 1→8 --}}
                <text x="450" y="165" text-anchor="middle" font-size="10" fill="#6b7280">چپ (Q3)</text>
                @for($tooth = 1; $tooth <= 8; $tooth++)
                    @php
                        $x = 350 + ($tooth - 1) * 25;
                        $y = 175;
                        $treated = isset($teethTreatments['Q3'][(string) $tooth]);
                    @endphp
                    <rect x="{{ $x }}" y="{{ $y }}" width="20" height="25"
                          fill="{{ $treated ? '#fef2f2' : 'white' }}"
                          stroke="{{ $treated ? '#ef4444' : '#d1d5db' }}"
                          stroke-width="1" rx="3"/>
                    <text x="{{ $x + 10 }}" y="{{ $y + 16 }}" text-anchor="middle" font-size="9"
                          fill="{{ $treated ? '#dc2626' : '#6b7280' }}" font-weight="{{ $treated ? 'bold' : 'normal' }}">{{ $tooth }}</text>
                @endfor

                {{-- Legend --}}
                <rect x="140" y="245" width="15" height="15" fill="white" stroke="#d1d5db" stroke-width="1" rx="2"/>
                <text x="162" y="257" font-size="10" fill="#374151">بدون تداوی</text>
                <rect x="350" y="245" width="15" height="15" fill="#fef2f2" stroke="#ef4444" stroke-width="1" rx="2"/>
                <text x="372" y="257" font-size="10" fill="#374151">تداوی لازم دارد</text>
            </svg>
        </div>

        {{-- Treatment summary --}}
        <div class="summary-card">
            <h2 class="chart-title">خلاصه تداوی</h2>

            @if(!empty($teethTreatments))
                <div class="quad-grid">
                    @foreach($quadrantNames as $quadrant => $quadrantName)
                        <div class="quad-cell">
                            <h3>{{ $quadrantName }} ({{ $quadrant }})</h3>
                            @if(isset($teethTreatments[$quadrant]))
                                @foreach($teethTreatments[$quadrant] as $tooth => $treatments)
                                    <div class="tooth-block">
                                        <div class="t">دندان {{ $tooth }}:</div>
                                        @foreach($treatments as $treatment)
                                            <div class="svc">
                                                <span>• {{ $treatment['service_name'] }}</span>
                                                <span class="num">{{ number_format($treatment['final_price'], 0) }}</span>
                                            </div>
                                        @endforeach
                                    </div>
                                @endforeach
                            @endif
                        </div>
                    @endforeach
                </div>
            @endif

            @if(!empty($externalServices))
                <div class="external">
                    <h3>خدمات عمومی / خارجی</h3>
                    @foreach($externalServices as $service)
                        <div class="ext-item">
                            <div>
                                <div>{{ $service['service_name'] }}</div>
                                @if(!empty($service['note']))
                                    <div class="n">{{ $service['note'] }}</div>
                                @endif
                            </div>
                            <div class="num">{{ number_format($service['final_price'], 0) }} {{ $currency }}</div>
                        </div>
                    @endforeach
                </div>
            @endif

            <div class="total-row">
                <span>مجموع پلان تداوی</span>
                <span class="num">{{ number_format($total, 0) }} {{ $currency }}</span>
            </div>
        </div>

        <div class="footer">
            @if($clinic?->footer_note)
                <div>{{ $clinic->footer_note }}</div>
            @endif
            <div>چاپ: {{ now()->format('Y-m-d H:i:s') }}</div>
        </div>
    </div>

    <script>
        window.addEventListener('load', function () {
            setTimeout(function () { window.print(); }, 300);
        });
    </script>
</body>
</html>
