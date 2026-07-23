@php
    use Illuminate\Support\Facades\Storage;

    /** Patient records dossier — branded A4 print, sections chosen by the user. */
    $has = fn (string $s) => in_array($s, $sections, true);

    $clinicName = $clinic?->clinic_name_dari ?: ($clinic?->clinic_name ?: config('app.name'));
    $clinicNameEn = $clinic?->clinic_name;
    $logo = $clinic?->logo_path ? Storage::url($clinic->logo_path) : null;
    $specialtyLines = is_array($clinic?->specialty_lines) ? $clinic->specialty_lines : [];
    $phones = is_array($clinic?->phones) ? $clinic->phones : [];

    $sexLabels = ['M' => 'مرد', 'F' => 'زن'];
    $planStatus = ['pending' => 'در انتظار', 'in_progress' => 'در جریان', 'completed' => 'تکمیل شده', 'cancelled' => 'لغو شده'];
    $payStatus = ['pending' => 'در انتظار', 'partial' => 'قسمی', 'completed' => 'تکمیل شده'];
    $apptStatus = ['scheduled' => 'زمان‌بندی شده', 'completed' => 'تکمیل شده', 'cancelled' => 'لغو شده', 'no_show' => 'غیرحاضر'];
    $conditionLabels = [
        'caries' => 'پوسیدگی', 'filled' => 'پر شده', 'missing' => 'کشیده شده', 'crown' => 'روکش',
        'implant' => 'ایمپلنت', 'bridge' => 'بریج', 'root_canal' => 'عصب‌کشی', 'extraction_needed' => 'نیاز به کشیدن',
        'fracture' => 'شکستگی', 'mobility' => 'لقی', 'healthy' => 'سالم',
    ];
    $quadrantNames = ['Q1' => 'بالا راست', 'Q2' => 'بالا چپ', 'Q3' => 'پایین چپ', 'Q4' => 'پایین راست'];

    $medicalConditions = $patient->conditions->where('type', 'medical_history')->pluck('value')->values();
    $treatmentTags = $patient->conditions->where('type', 'treatment')->pluck('value')->values();
    $habits = $patient->conditions->where('type', 'habit')->pluck('value')->values();
    $pain = $patient->painHistory;

    $fmtDate = fn ($d) => $d ? \Illuminate\Support\Carbon::parse($d)->format('Y-m-d') : '—';
    $money = fn ($n) => number_format((float) $n, 0);
@endphp
<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>سوابق مریض — {{ $patient->full_name }}</title>
    <style>
        @page { size: A4; margin: 14mm 12mm 20mm; }

        * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }

        html, body {
            margin: 0; padding: 0; background: #e5e7eb;
            font-family: 'Vazirmatn', 'Segoe UI', Tahoma, 'DejaVu Sans', sans-serif;
            color: #111827; font-size: 12px; line-height: 1.6;
        }

        .toolbar {
            position: fixed; top: 12px; inset-inline-start: 50%; transform: translateX(50%);
            display: flex; gap: 8px; background: #1f2937; padding: 8px 14px; border-radius: 999px;
            box-shadow: 0 6px 18px rgba(0,0,0,.25); z-index: 1000;
        }
        .toolbar button { border: none; border-radius: 999px; padding: 6px 16px; font-size: 13px; font-weight: 600; cursor: pointer; font-family: inherit; }
        .toolbar .print-btn { background: #10b981; color: #fff; }
        .toolbar .close-btn { background: transparent; color: #d1d5db; border: 1px solid #4b5563; }

        .page { width: 100%; max-width: 210mm; background: #fff; margin: 64px auto 24px; padding: 12mm; box-shadow: 0 8px 30px rgba(0,0,0,.15); }

        /* Header */
        .doc-header {
            display: flex; justify-content: space-between; align-items: center; gap: 14px;
            background: linear-gradient(135deg, #1d4ed8, #0e7490); color: #fff;
            padding: 14px 18px; border-radius: 10px;
        }
        .doc-header .brand { display: flex; align-items: center; gap: 12px; }
        .doc-header .logo { width: 54px; height: 54px; border-radius: 10px; background: #fff; object-fit: contain; padding: 4px; }
        .doc-header .clinic-name { font-size: 18px; font-weight: 800; }
        .doc-header .clinic-sub { font-size: 10.5px; opacity: .9; }
        .doc-header .meta { text-align: end; font-size: 11px; opacity: .95; }
        .doc-header .meta .title { font-size: 15px; font-weight: 800; opacity: 1; }

        /* Patient strip */
        .patient-strip { margin-top: 14px; border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px 14px; background: #f9fafb; }
        .kv-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px 18px; }
        .kv { display: flex; flex-direction: column; }
        .kv .k { font-size: 10px; color: #6b7280; }
        .kv .v { font-size: 12px; font-weight: 700; }
        .num { font-family: 'Courier New', monospace; direction: ltr; unicode-bidi: embed; }

        /* Sections */
        .section { margin-top: 18px; break-inside: avoid; }
        .section-title { display: flex; align-items: center; gap: 8px; font-size: 13.5px; font-weight: 800; color: #1d4ed8; border-bottom: 2px solid #dbeafe; padding-bottom: 5px; margin-bottom: 10px; }
        .section-title .n { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; border-radius: 6px; background: #1d4ed8; color: #fff; font-size: 11px; }

        table { width: 100%; border-collapse: collapse; font-size: 11px; }
        th, td { border: 1px solid #e5e7eb; padding: 5px 7px; text-align: start; vertical-align: top; }
        thead th { background: #eff6ff; color: #1e3a8a; font-weight: 700; }
        tbody tr:nth-child(even) { background: #f9fafb; }

        .card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px 12px; margin-bottom: 10px; break-inside: avoid; }
        .card-head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; align-items: center; margin-bottom: 8px; }
        .card-title { font-weight: 800; font-size: 12.5px; }
        .muted { color: #6b7280; }
        .empty { color: #9ca3af; font-style: italic; padding: 4px 0; }

        .badge { display: inline-block; padding: 2px 8px; font-size: 10px; font-weight: 700; border-radius: 4px; }
        .b-completed { background: #dcfce7; color: #166534; }
        .b-in_progress, .b-partial, .b-scheduled { background: #dbeafe; color: #1e40af; }
        .b-pending { background: #fef3c7; color: #92400e; }
        .b-cancelled, .b-no_show { background: #fee2e2; color: #991b1b; }

        .chips { display: flex; flex-wrap: wrap; gap: 5px; }
        .chip { background: #eef2ff; color: #3730a3; border: 1px solid #e0e7ff; border-radius: 999px; padding: 2px 9px; font-size: 10.5px; }

        .tot { text-align: end; font-weight: 800; color: #1d4ed8; margin-top: 6px; }
        .notes-list { list-style: none; padding: 0; margin: 8px 0 0; }
        .notes-list li { border-inline-start: 2px solid #93c5fd; padding: 2px 10px; margin-bottom: 6px; }
        .notes-list .meta { font-size: 10px; color: #6b7280; }

        /* Repeating footer */
        .doc-footer {
            position: fixed; bottom: 0; inset-inline: 0; text-align: center;
            font-size: 9.5px; color: #6b7280; padding: 5px 12px; border-top: 1px solid #e5e7eb; background: #fff;
        }

        @media print {
            html, body { background: #fff; }
            .toolbar { display: none; }
            .page { margin: 0 auto; box-shadow: none; max-width: none; padding: 0; }
        }
    </style>
</head>
<body>
    <div class="toolbar">
        <button class="print-btn" onclick="window.print()">چاپ / ذخیره PDF</button>
        <button class="close-btn" onclick="window.close()">بستن</button>
    </div>

    <div class="page">
        {{-- ===== Header ===== --}}
        <div class="doc-header">
            <div class="brand">
                @if ($logo)
                    <img class="logo" src="{{ $logo }}" alt="logo">
                @endif
                <div>
                    <div class="clinic-name">{{ $clinicName }}</div>
                    @if ($clinicNameEn && $clinicNameEn !== $clinicName)
                        <div class="clinic-sub">{{ $clinicNameEn }}</div>
                    @endif
                    @foreach ($specialtyLines as $line)
                        <div class="clinic-sub">{{ $line }}</div>
                    @endforeach
                    @if ($clinic?->clinic_address)
                        <div class="clinic-sub">{{ $clinic->clinic_address }}</div>
                    @endif
                </div>
            </div>
            <div class="meta">
                <div class="title">سوابق مریض</div>
                <div>تاریخ چاپ: <span class="num">{{ now()->format('Y-m-d H:i') }}</span></div>
                @foreach ($phones as $p)
                    <div class="num">{{ $p['number'] ?? '' }}</div>
                @endforeach
                @if (! $phones && $clinic?->phone_number)
                    <div class="num">{{ $clinic->phone_number }}</div>
                @endif
            </div>
        </div>

        {{-- ===== Patient identity (always) ===== --}}
        <div class="patient-strip">
            <div class="kv-grid">
                <div class="kv"><span class="k">نام</span><span class="v">{{ $patient->full_name }}</span></div>
                <div class="kv"><span class="k">کود مریض</span><span class="v num">{{ $patient->patient_code }}</span></div>
                @if ($patient->patient_number)
                    <div class="kv"><span class="k">شماره</span><span class="v num">{{ $patient->patient_number }}</span></div>
                @endif
                @if ($patient->father_name)
                    <div class="kv"><span class="k">نام پدر</span><span class="v">{{ $patient->father_name }}</span></div>
                @endif
                @if ($patient->age !== null)
                    <div class="kv"><span class="k">سن</span><span class="v">{{ $patient->age }}</span></div>
                @endif
                <div class="kv"><span class="k">جنسیت</span><span class="v">{{ $sexLabels[$patient->sex] ?? $patient->sex }}</span></div>
            </div>
        </div>

        {{-- ===== 1. Patient info ===== --}}
        @if ($has('info'))
            <div class="section">
                <div class="section-title"><span class="n">١</span> معلومات مریض</div>
                <div class="kv-grid">
                    @if ($patient->phone)<div class="kv"><span class="k">تلیفون</span><span class="v num">{{ $patient->phone }}</span></div>@endif
                    @if ($patient->relative_phone)<div class="kv"><span class="k">تلیفون اقارب</span><span class="v num">{{ $patient->relative_phone }}</span></div>@endif
                    @if ($patient->blood_type)<div class="kv"><span class="k">گروپ خون</span><span class="v">{{ $patient->blood_type }}</span></div>@endif
                    @if ($patient->marital_status)<div class="kv"><span class="k">وضعیت مدنی</span><span class="v">{{ $patient->marital_status }}</span></div>@endif
                    @if ($patient->occupation)<div class="kv"><span class="k">وظیفه</span><span class="v">{{ $patient->occupation }}</span></div>@endif
                    @if ($patient->email)<div class="kv"><span class="k">ایمیل</span><span class="v num">{{ $patient->email }}</span></div>@endif
                    @if ($patient->reg_date)<div class="kv"><span class="k">تاریخ ثبت</span><span class="v num">{{ $fmtDate($patient->reg_date) }}</span></div>@endif
                    @if ($patient->assignedDoctor)<div class="kv"><span class="k">داکتر معالج</span><span class="v">{{ $patient->assignedDoctor->name }}</span></div>@endif
                </div>
                @if ($patient->address)
                    <div style="margin-top:8px"><span class="k muted">آدرس:</span> {{ $patient->address }}</div>
                @endif
            </div>
        @endif

        {{-- ===== 2. Medical history ===== --}}
        @if ($has('medical'))
            <div class="section">
                <div class="section-title"><span class="n">٢</span> سوابق طبی</div>

                @if ($medicalConditions->isNotEmpty())
                    <div style="margin-bottom:8px"><span class="muted">شرایط طبی:</span>
                        <div class="chips">@foreach ($medicalConditions as $c)<span class="chip">{{ $c }}</span>@endforeach</div>
                    </div>
                @endif
                @if ($treatmentTags->isNotEmpty())
                    <div style="margin-bottom:8px"><span class="muted">تداوی‌های قبلی:</span>
                        <div class="chips">@foreach ($treatmentTags as $c)<span class="chip">{{ $c }}</span>@endforeach</div>
                    </div>
                @endif
                @if ($habits->isNotEmpty())
                    <div style="margin-bottom:8px"><span class="muted">عادات:</span>
                        <div class="chips">@foreach ($habits as $c)<span class="chip">{{ $c }}</span>@endforeach</div>
                    </div>
                @endif

                @if ($pain && $pain->has_pain)
                    <div class="card">
                        <div class="card-title">سابقه درد</div>
                        <div class="kv-grid">
                            @if ($pain->onset)<div class="kv"><span class="k">شروع</span><span class="v">{{ $pain->onset }}</span></div>@endif
                            @if ($pain->duration)<div class="kv"><span class="k">مدت</span><span class="v">{{ $pain->duration }}</span></div>@endif
                            @if ($pain->nature)<div class="kv"><span class="k">نوعیت</span><span class="v">{{ $pain->nature }}</span></div>@endif
                            @if ($pain->character)<div class="kv"><span class="k">خصوصیت</span><span class="v">{{ $pain->character }}</span></div>@endif
                        </div>
                        @if ($pain->remarks)<div style="margin-top:6px" class="muted">{{ $pain->remarks }}</div>@endif
                    </div>
                @endif

                @if ($patient->medicalHistories->isNotEmpty())
                    <table>
                        <thead><tr><th>مرض</th><th>تشخیص</th><th>تداوی</th><th>وضعیت</th><th>تاریخ</th></tr></thead>
                        <tbody>
                            @foreach ($patient->medicalHistories as $h)
                                <tr>
                                    <td>{{ $h->condition ?: '—' }}</td>
                                    <td>{{ $h->description ?: '—' }}</td>
                                    <td>{{ $h->treatment ?: '—' }}</td>
                                    <td>{{ $h->status ?: '—' }}</td>
                                    <td class="num">{{ $fmtDate($h->diagnosis_date) }}</td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                @endif

                @if ($medicalConditions->isEmpty() && $treatmentTags->isEmpty() && $habits->isEmpty() && (! $pain || ! $pain->has_pain) && $patient->medicalHistories->isEmpty())
                    <div class="empty">سابقه طبی ثبت نشده.</div>
                @endif
            </div>
        @endif

        {{-- ===== 3. Dental chart ===== --}}
        @if ($has('dental_chart'))
            @php $chartTeeth = $patient->dentalChart?->teeth->filter(fn ($t) => ! empty($t->conditions)) ?? collect(); @endphp
            <div class="section">
                <div class="section-title"><span class="n">٣</span> چارت دندان</div>
                @if ($chartTeeth->isNotEmpty())
                    <table>
                        <thead><tr><th style="width:70px">دندان</th><th>وضعیت</th><th>یادداشت</th></tr></thead>
                        <tbody>
                            @foreach ($chartTeeth->sortBy('tooth_number') as $t)
                                <tr>
                                    <td class="num">{{ $t->tooth_number }}</td>
                                    <td>@foreach (($t->conditions ?? []) as $c)<span class="chip">{{ $conditionLabels[$c] ?? $c }}</span> @endforeach</td>
                                    <td>{{ $t->surface_notes ?: '—' }}</td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                @else
                    <div class="empty">وضعیتی برای دندان‌ها ثبت نشده.</div>
                @endif
            </div>
        @endif

        {{-- ===== 4. Treatment plans ===== --}}
        @if ($has('treatments'))
            <div class="section">
                <div class="section-title"><span class="n">٤</span> پلان‌های تداوی</div>
                @forelse ($plans as $plan)
                    @php $planTotal = $plan->treatement_plan_items->sum('final_price'); @endphp
                    <div class="card">
                        <div class="card-head">
                            <span class="card-title">پلان #{{ $plan->id }}
                                <span class="badge b-{{ $plan->status }}">{{ $planStatus[$plan->status] ?? $plan->status }}</span>
                            </span>
                            <span class="muted num">{{ $fmtDate($plan->start_date) }} — {{ $fmtDate($plan->end_date) }}</span>
                        </div>
                        @if ($plan->doctor)<div class="muted" style="margin-bottom:6px">داکتر: {{ $plan->doctor->name }}</div>@endif
                        @if ($plan->description)<div style="margin-bottom:6px">{{ $plan->description }}</div>@endif

                        @if ($plan->treatement_plan_items->isNotEmpty())
                            <table>
                                <thead><tr><th>خدمت</th><th style="width:70px">دندان</th><th style="width:40px">تعداد</th><th style="width:80px">قیمت</th><th style="width:80px">مجموع</th></tr></thead>
                                <tbody>
                                    @foreach ($plan->treatement_plan_items as $it)
                                        <tr>
                                            <td>{{ $it->service?->name ?? '—' }}@if ($it->note)<div class="muted" style="font-size:10px">{{ $it->note }}</div>@endif</td>
                                            <td class="num">{{ $it->is_general_service ? 'عمومی' : (($quadrantNames[$it->quadrant] ?? $it->quadrant) . ' ' . $it->tooth_number) }}</td>
                                            <td class="num">{{ $it->quantity ?? 1 }}</td>
                                            <td class="num">{{ $money($it->services_price) }}</td>
                                            <td class="num">{{ $money($it->final_price) }}</td>
                                        </tr>
                                    @endforeach
                                </tbody>
                            </table>
                            <div class="tot num">مجموع: {{ $money($planTotal) }}</div>
                        @endif

                        @if ($plan->notes->isNotEmpty())
                            <div class="muted" style="margin-top:8px">یادداشت‌های پیشرفت:</div>
                            <ul class="notes-list">
                                @foreach ($plan->notes->sortByDesc('created_at') as $n)
                                    <li>
                                        <div>{{ $n->note }}</div>
                                        <div class="meta">{{ $n->author?->name }} · <span class="num">{{ $n->created_at?->format('Y-m-d H:i') }}</span></div>
                                    </li>
                                @endforeach
                            </ul>
                        @endif
                    </div>
                @empty
                    <div class="empty">پلان تداوی ثبت نشده.</div>
                @endforelse
            </div>
        @endif

        {{-- ===== 5. Payments ===== --}}
        @if ($has('payments'))
            <div class="section">
                <div class="section-title"><span class="n">٥</span> پرداخت‌ها</div>
                @if ($patient->payments->isNotEmpty())
                    <table>
                        <thead><tr><th>پلان</th><th>مجموع</th><th>تخفیف</th><th>پرداخت شده</th><th>باقی</th><th>وضعیت</th><th>تاریخ</th></tr></thead>
                        <tbody>
                            @foreach ($patient->payments as $pay)
                                <tr>
                                    <td class="num">#{{ $pay->treatment_plan_id }}</td>
                                    <td class="num">{{ $money($pay->total_amount) }}</td>
                                    <td class="num">{{ $money($pay->discount_amount) }}</td>
                                    <td class="num">{{ $money($pay->paid_amount) }}</td>
                                    <td class="num">{{ $money($pay->remaining_amount) }}</td>
                                    <td><span class="badge b-{{ $pay->status }}">{{ $payStatus[$pay->status] ?? $pay->status }}</span></td>
                                    <td class="num">{{ $fmtDate($pay->created_at) }}</td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                @else
                    <div class="empty">پرداختی ثبت نشده.</div>
                @endif
            </div>
        @endif

        {{-- ===== 6. Prescriptions ===== --}}
        @if ($has('prescriptions'))
            <div class="section">
                <div class="section-title"><span class="n">٦</span> نسخه‌ها</div>
                @forelse ($patient->prescriptions as $rx)
                    <div class="card">
                        <div class="card-head">
                            <span class="card-title">نسخه <span class="num">{{ $rx->prescription_number ?? ('#'.$rx->id) }}</span></span>
                            <span class="muted num">{{ $fmtDate($rx->date) }}</span>
                        </div>
                        @if ($rx->doctor)<div class="muted" style="margin-bottom:4px">داکتر: {{ $rx->doctor->name }}</div>@endif
                        @if (is_array($rx->diagnoses) && count($rx->diagnoses))
                            <div class="chips" style="margin-bottom:6px">@foreach ($rx->diagnoses as $d)<span class="chip">{{ $d }}</span>@endforeach</div>
                        @endif
                        @if ($rx->items->isNotEmpty())
                            <table>
                                <thead><tr><th>دوا</th><th>قوت</th><th>خوراک</th><th>دفعات</th><th>مدت</th></tr></thead>
                                <tbody>
                                    @foreach ($rx->items as $it)
                                        <tr>
                                            <td>{{ $it->medicine_name }}@if ($it->form)<span class="muted"> ({{ $it->form }})</span>@endif</td>
                                            <td>{{ $it->strength ?: '—' }}</td>
                                            <td>{{ $it->dosage ?: '—' }}</td>
                                            <td>{{ $it->frequency ?: '—' }}</td>
                                            <td>{{ $it->duration ?: '—' }}</td>
                                        </tr>
                                    @endforeach
                                </tbody>
                            </table>
                        @endif
                        @if ($rx->instructions)<div class="muted" style="margin-top:6px">{{ $rx->instructions }}</div>@endif
                    </div>
                @empty
                    <div class="empty">نسخه‌ای ثبت نشده.</div>
                @endforelse
            </div>
        @endif

        {{-- ===== 7. Visit notes ===== --}}
        @if ($has('visit_notes'))
            <div class="section">
                <div class="section-title"><span class="n">٧</span> یادداشت‌های معاینه</div>
                @forelse ($patient->visitNotes as $vn)
                    <div class="card">
                        <div class="card-head">
                            <span class="card-title">{{ $vn->doctor?->name ?? 'معاینه' }}</span>
                            <span class="muted num">{{ $fmtDate($vn->created_at) }}</span>
                        </div>
                        @if ($vn->chief_complaint)<div><span class="muted">شکایت اصلی:</span> {{ $vn->chief_complaint }}</div>@endif
                        @if ($vn->clinical_findings)<div><span class="muted">یافته‌ها:</span> {{ $vn->clinical_findings }}</div>@endif
                        @if ($vn->procedures_performed)<div><span class="muted">پروسیجرها:</span> {{ $vn->procedures_performed }}</div>@endif
                        @if ($vn->patient_instructions)<div><span class="muted">هدایات:</span> {{ $vn->patient_instructions }}</div>@endif
                        @if ($vn->next_visit_plan)<div><span class="muted">پلان بعدی:</span> {{ $vn->next_visit_plan }}</div>@endif
                        @if ($vn->notes)<div class="muted" style="margin-top:4px">{{ $vn->notes }}</div>@endif
                    </div>
                @empty
                    <div class="empty">یادداشت معاینه‌ای ثبت نشده.</div>
                @endforelse
            </div>
        @endif

        {{-- ===== 8. Appointments ===== --}}
        @if ($has('appointments'))
            <div class="section">
                <div class="section-title"><span class="n">٨</span> نوبت‌ها</div>
                @if ($patient->appointments->isNotEmpty())
                    <table>
                        <thead><tr><th>تاریخ</th><th>ساعت</th><th>داکتر</th><th>اتاق</th><th>وضعیت</th></tr></thead>
                        <tbody>
                            @foreach ($patient->appointments as $a)
                                <tr>
                                    <td class="num">{{ $fmtDate($a->appointment_date) }}</td>
                                    <td class="num">{{ $a->appointment_time?->format('H:i') ?? '—' }}</td>
                                    <td>{{ $a->dentist?->name ?? '—' }}</td>
                                    <td>{{ $a->room ?: '—' }}</td>
                                    <td><span class="badge b-{{ $a->status }}">{{ $apptStatus[$a->status] ?? $a->status }}</span></td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                @else
                    <div class="empty">نوبتی ثبت نشده.</div>
                @endif
            </div>
        @endif

        {{-- ===== 9. Orthodontics ===== --}}
        @if ($has('ortho'))
            <div class="section">
                <div class="section-title"><span class="n">٩</span> ارتودنسی</div>
                @forelse ($patient->orthoRecords as $rec)
                    <div class="card">
                        <div class="card-head">
                            <span class="card-title">فایل <span class="num">{{ $rec->file_no ?? ('#'.$rec->id) }}</span></span>
                            <span class="muted num">{{ $fmtDate($rec->start_date) }} — {{ $fmtDate($rec->estimated_end_date) }}</span>
                        </div>
                        <div class="kv-grid">
                            @if ($rec->doctor)<div class="kv"><span class="k">داکتر</span><span class="v">{{ $rec->doctor->name }}</span></div>@endif
                            @if ($rec->bracket_type)<div class="kv"><span class="k">براکت</span><span class="v">{{ $rec->bracket_type }}</span></div>@endif
                            <div class="kv"><span class="k">فیس مجموعی</span><span class="v num">{{ $money($rec->total_fee) }}</span></div>
                            <div class="kv"><span class="k">باقی</span><span class="v num">{{ $money($rec->remaining_amount) }}</span></div>
                        </div>
                        @if ($rec->diagnosis)<div style="margin-top:6px"><span class="muted">تشخیص:</span> {{ $rec->diagnosis }}</div>@endif
                        @if ($rec->treatment_plan)<div><span class="muted">پلان:</span> {{ $rec->treatment_plan }}</div>@endif
                        @if ($rec->visits->isNotEmpty())
                            <table style="margin-top:6px">
                                <thead><tr><th>تاریخ مراجعه</th><th>ملاحظات</th><th>مراجعه بعدی</th></tr></thead>
                                <tbody>
                                    @foreach ($rec->visits as $v)
                                        <tr>
                                            <td class="num">{{ $fmtDate($v->visit_date) }}</td>
                                            <td>{{ $v->comments ?: '—' }}</td>
                                            <td class="num">{{ $fmtDate($v->next_visit_date) }}</td>
                                        </tr>
                                    @endforeach
                                </tbody>
                            </table>
                        @endif
                    </div>
                @empty
                    <div class="empty">سابقه ارتودنسی ثبت نشده.</div>
                @endforelse
            </div>
        @endif

        {{-- ===== 10. Follow-ups ===== --}}
        @if ($has('follow_ups'))
            <div class="section">
                <div class="section-title"><span class="n">١٠</span> پیگیری‌ها</div>
                @if ($patient->followUps->isNotEmpty())
                    <table>
                        <thead><tr><th>تاریخ</th><th>ساعت</th><th>داکتر</th><th>پیشرفت تداوی</th><th>یادداشت</th></tr></thead>
                        <tbody>
                            @foreach ($patient->followUps as $f)
                                <tr>
                                    <td class="num">{{ $fmtDate($f->follow_up_date) }}</td>
                                    <td class="num">{{ $f->follow_up_time?->format('H:i') ?? '—' }}</td>
                                    <td>{{ $f->dentist?->name ?? '—' }}</td>
                                    <td>{{ $f->treatment_progress ?: '—' }}</td>
                                    <td>{{ $f->notes ?: '—' }}</td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                @else
                    <div class="empty">پیگیری‌ای ثبت نشده.</div>
                @endif
            </div>
        @endif

        {{-- ===== 11. Files / X-rays ===== --}}
        @if ($has('files'))
            <div class="section">
                <div class="section-title"><span class="n">١١</span> فایل‌ها و رادیوگرافی</div>
                @if ($patient->patientFiles->isNotEmpty())
                    <table>
                        <thead><tr><th>عنوان</th><th>نوع</th><th>تاریخ</th><th>توضیحات</th></tr></thead>
                        <tbody>
                            @foreach ($patient->patientFiles as $file)
                                <tr>
                                    <td>{{ $file->title ?: $file->file_name }}</td>
                                    <td>{{ $file->file_type ?: '—' }}</td>
                                    <td class="num">{{ $fmtDate($file->date) }}</td>
                                    <td>{{ $file->description ?: '—' }}</td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                @else
                    <div class="empty">فایلی ثبت نشده.</div>
                @endif
            </div>
        @endif
    </div>

    <div class="doc-footer">
        {{ $clinicName }}@if ($clinic?->footer_note) — {{ $clinic->footer_note }} @endif · {{ $patient->full_name }} ({{ $patient->patient_code }})
    </div>

    <script>
        window.addEventListener('load', function () {
            setTimeout(function () { window.print(); }, 350);
        });
    </script>
</body>
</html>
