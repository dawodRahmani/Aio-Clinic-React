@php
    /** A4 payment invoice (ported from DCMIS livewire/payment-invoice). */
    $remaining = (float) ($payment->remaining_amount ?? 0);
    $paid = (float) ($payment->paid_amount ?? 0);
    $discountAmount = (float) ($payment->discount_amount ?? 0);
    $discountPercentage = (float) ($payment->discount_percentage ?? 0);
    $currency = $clinic->currency ?? 'AFG';
    $patient = $payment->treatmentPlan?->patient;
    $statusClass = $remaining <= 0 ? 'paid' : ($paid > 0 ? 'partial' : 'unpaid');
@endphp
<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>بل پرداخت #{{ $payment->id }}</title>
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
            font-size: 13px;
            line-height: 1.7;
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
            min-height: 280mm;
            background: #fff;
            margin: 64px auto 24px;
            padding: 14mm;
            box-shadow: 0 8px 30px rgba(0, 0, 0, .15);
        }

        .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 16px;
            border-bottom: 3px solid #111827;
            padding-bottom: 12px;
            margin-bottom: 16px;
        }
        .clinic-name { font-size: 20px; font-weight: 800; }
        .clinic-meta { font-size: 11px; color: #4b5563; }
        .doc-title { text-align: end; }
        .doc-title h1 { margin: 0; font-size: 18px; }
        .doc-title .num { font-family: 'Courier New', monospace; font-weight: bold; direction: ltr; }

        .section { margin-bottom: 16px; }
        .section-header {
            background: #f3f4f6;
            border: 1px solid #e5e7eb;
            border-bottom: none;
            padding: 6px 12px;
            font-weight: 700;
            font-size: 13px;
        }
        .section-content { border: 1px solid #e5e7eb; padding: 12px; }

        .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 24px; }
        .info-row { display: flex; gap: 8px; }
        .info-label { color: #6b7280; min-width: 90px; }
        .info-value { font-weight: 600; }

        table.amounts { width: 100%; border-collapse: collapse; }
        table.amounts th, table.amounts td {
            border: 1px solid #e5e7eb;
            padding: 7px 12px;
            text-align: start;
        }
        table.amounts th { background: #f9fafb; font-size: 12px; }
        .amount { font-family: 'Courier New', monospace; font-weight: 700; white-space: nowrap; direction: ltr; text-align: end; }
        .amount-positive { color: #047857; }
        .amount-negative { color: #b91c1c; }
        .row-total { background: #f8f9fa; font-weight: bold; }
        .row-discount td { color: #92400e; }

        .badge {
            display: inline-block;
            padding: 2px 10px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 700;
        }
        .badge.paid { background: #dcfce7; color: #166534; }
        .badge.partial { background: #ffedd5; color: #9a3412; }
        .badge.unpaid { background: #fee2e2; color: #991b1b; }

        .summary-box {
            margin-top: 14px;
            border: 2px solid #111827;
            padding: 12px;
            text-align: center;
        }
        .summary-box .summary-label { font-size: 12px; color: #4b5563; }
        .summary-box .summary-value { font-size: 18px; font-weight: 800; letter-spacing: 1px; }
        .summary-box.paid { background: #e6ffe6; }
        .summary-box.partial { background: #fff3e6; }
        .summary-box.unpaid { background: #ffe6e6; }

        .installments { margin-top: 8px; }
        .footer { margin-top: 20px; text-align: center; font-size: 11px; color: #6b7280; }

        @media print {
            html, body { background: #fff; }
            .toolbar { display: none !important; }
            .page {
                max-width: none;
                margin: 0;
                padding: 0;
                box-shadow: none;
                min-height: 0;
            }
        }
    </style>
</head>
<body>
    <div class="toolbar">
        <button class="print-btn" onclick="window.print()">🖨 چاپ بل</button>
        <button class="close-btn" onclick="window.close()">✕</button>
    </div>

    <div class="page">
        {{-- Header --}}
        <div class="header">
            <div>
                <div class="clinic-name">{{ $clinic->clinic_name_dari ?? $clinic->clinic_name ?? config('app.name') }}</div>
                @if($clinic?->clinic_address)
                    <div class="clinic-meta">{{ $clinic->clinic_address }}</div>
                @endif
                @if($clinic?->phone_number)
                    <div class="clinic-meta">تلفون: {{ $clinic->phone_number }}</div>
                @endif
                @if($clinic?->email)
                    <div class="clinic-meta">{{ $clinic->email }}</div>
                @endif
            </div>
            <div class="doc-title">
                <h1>بل پرداخت</h1>
                <div class="num">#{{ $payment->id }}</div>
                <div class="clinic-meta">تاریخ بل: {{ $payment->created_at?->format('Y-m-d H:i') }}</div>
            </div>
        </div>

        {{-- Patient information --}}
        <div class="section">
            <div class="section-header">معلومات مریض</div>
            <div class="section-content">
                <div class="info-grid">
                    <div class="info-row">
                        <span class="info-label">نام:</span>
                        <span class="info-value">{{ trim(($patient->full_name ?? '—').' '.($patient->surname ?? '')) }}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">تلفون:</span>
                        <span class="info-value">{{ $patient->phone ?? '—' }}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">داکتر:</span>
                        <span class="info-value">{{ $payment->treatmentPlan?->doctor?->name ?? '—' }}</span>
                    </div>
                    <div class="info-row" style="grid-column: 1 / -1;">
                        <span class="info-label">پلان تداوی:</span>
                        <span class="info-value">{{ $payment->treatmentPlan?->description ?? '—' }}</span>
                    </div>
                </div>
            </div>
        </div>

        {{-- Payment details --}}
        <div class="section">
            <div class="section-header">جزئیات پرداخت</div>
            <div class="section-content">
                <table class="amounts">
                    <thead>
                        <tr>
                            <th>شرح</th>
                            <th style="text-align:end;">مبلغ ({{ $currency }})</th>
                            <th>حالت</th>
                        </tr>
                    </thead>
                    <tbody>
                        @if($discountAmount > 0 || $discountPercentage > 0)
                            <tr>
                                <td>مبلغ اصلی تداوی</td>
                                <td class="amount">{{ number_format((float) ($payment->original_amount ?? 0), 2) }}</td>
                                <td><span class="badge partial">قبل از تخفیف</span></td>
                            </tr>
                            <tr class="row-discount">
                                <td>
                                    تخفیف
                                    @if($discountPercentage > 0)
                                        ({{ rtrim(rtrim(number_format($discountPercentage, 2), '0'), '.') }}٪)
                                    @endif
                                </td>
                                <td class="amount amount-negative">-{{ number_format($discountAmount, 2) }}</td>
                                <td><span class="badge partial">تطبیق شده</span></td>
                            </tr>
                        @endif
                        <tr>
                            <td>مجموع مبلغ تداوی</td>
                            <td class="amount amount-positive">{{ number_format((float) ($payment->total_amount ?? 0), 2) }}</td>
                            <td><span class="badge paid">محاسبه شده</span></td>
                        </tr>
                        <tr>
                            <td>مبلغ پرداخت‌شده</td>
                            <td class="amount amount-positive">{{ number_format($paid, 2) }}</td>
                            <td><span class="badge paid">دریافت شده</span></td>
                        </tr>
                        <tr class="row-total">
                            <td>باقی‌مانده</td>
                            <td class="amount {{ $remaining > 0 ? 'amount-negative' : 'amount-positive' }}">{{ number_format($remaining, 2) }}</td>
                            <td>
                                @if($remaining > 0)
                                    <span class="badge unpaid">باقی‌دار</span>
                                @else
                                    <span class="badge paid">تصفیه شده</span>
                                @endif
                            </td>
                        </tr>
                    </tbody>
                </table>

                {{-- Installments --}}
                @if($payment->paymentItems->isNotEmpty())
                    <div class="installments">
                        <table class="amounts" style="margin-top: 10px;">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>تاریخ پرداخت</th>
                                    <th style="text-align:end;">مبلغ ({{ $currency }})</th>
                                </tr>
                            </thead>
                            <tbody>
                                @foreach($payment->paymentItems as $i => $item)
                                    <tr>
                                        <td>{{ $i + 1 }}</td>
                                        <td>{{ $item->created_at?->format('Y-m-d H:i') }}</td>
                                        <td class="amount">{{ number_format((float) $item->amount, 2) }}</td>
                                    </tr>
                                @endforeach
                            </tbody>
                        </table>
                    </div>
                @endif

                {{-- Status summary --}}
                <div class="summary-box {{ $statusClass }}">
                    <div class="summary-label">حالت پرداخت</div>
                    <div class="summary-value">
                        @if($statusClass === 'paid')
                            تصفیه شده — PAID IN FULL
                        @elseif($statusClass === 'partial')
                            قسماً پرداخت شده — PARTIALLY PAID
                        @else
                            پرداخت نشده — UNPAID
                        @endif
                    </div>
                </div>
            </div>
        </div>

        <div class="footer">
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
