@php
    /** 88mm thermal lab payment receipt (given to the laboratory/supplier). */
    $order = $payment->order;
    $patient = $order?->patient;
    $balance = (float) ($order->balance_due ?? 0);
    $paid = (float) ($order->paid_amount ?? 0);
    $currency = $clinic->currency ?? 'AFG';
    $statusClass = $balance <= 0 ? 'paid' : ($paid > 0 ? 'partial' : 'unpaid');
@endphp
<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>رسید پرداخت لابراتوار #{{ $payment->id }}</title>
    <style>
        /* Let the thermal printer driver decide the paper width (58/80/88mm). */
        @page {
            size: auto;
            margin: 0;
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
            color: #000;
        }

        /* Floating toolbar — screen only */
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

        /* Screen preview capped like a receipt; print fills the roll */
        .receipt {
            width: 100%;
            max-width: 80mm;
            background: #fff;
            margin: 64px auto 24px;
            padding: 6mm 5mm;
            box-shadow: 0 8px 30px rgba(0, 0, 0, .15);
            font-size: 12px;
            line-height: 1.6;
        }

        .center { text-align: center; }

        .clinic-name {
            font-size: 16px;
            font-weight: bold;
            letter-spacing: 1px;
            margin-bottom: 4px;
        }
        .clinic-info { font-size: 11px; }

        .divider { border: none; border-top: 1px dashed #000; margin: 8px 0; }
        .divider-solid { border: none; border-top: 2px solid #000; margin: 8px 0; }

        .title { text-align: center; font-size: 13px; font-weight: bold; margin: 8px 0; }

        .row {
            display: flex;
            justify-content: space-between;
            gap: 8px;
            margin: 3px 0;
        }
        .row .label { font-weight: bold; }
        .amount { font-family: 'Courier New', monospace; font-weight: bold; white-space: nowrap; direction: ltr; }

        .paid-amount {
            text-align: center;
            font-size: 15px;
            font-weight: bold;
            padding: 6px;
            margin: 6px 0;
            border: 1px dashed #000;
        }

        .total-row {
            font-size: 14px;
            font-weight: bold;
            padding-top: 6px;
            margin-top: 6px;
            border-top: 2px solid #000;
        }

        .status {
            text-align: center;
            font-weight: bold;
            letter-spacing: 1px;
            padding: 8px;
            margin: 10px 0;
            border: 2px solid #000;
            font-size: 13px;
        }
        .status.paid { background: #e6ffe6; }
        .status.partial { background: #fff3e6; }
        .status.unpaid { background: #ffe6e6; }

        .notes {
            font-size: 11px;
            margin: 8px 0;
            padding: 6px;
            border: 1px dashed #999;
        }

        .footer { text-align: center; font-size: 11px; margin-top: 8px; }
        .footer .meta { font-size: 9px; color: #333; margin-top: 6px; }

        @media print {
            html, body { background: #fff; }
            .toolbar { display: none !important; }
            .receipt {
                width: auto;
                max-width: none;
                margin: 0;
                padding: 3mm 4mm;
                box-shadow: none;
            }
        }
    </style>
</head>
<body>
    <div class="toolbar">
        <button class="print-btn" onclick="window.print()">🖨 چاپ رسید</button>
        <button class="close-btn" onclick="window.close()">✕</button>
    </div>

    <div class="receipt">
        {{-- Clinic header --}}
        <div class="center">
            <div class="clinic-name">{{ $clinic->clinic_name_dari ?? $clinic->clinic_name ?? config('app.name') }}</div>
            @if($clinic?->clinic_address)
                <div class="clinic-info">{{ $clinic->clinic_address }}</div>
            @endif
            @if($clinic?->phone_number)
                <div class="clinic-info">تلفون: {{ $clinic->phone_number }}</div>
            @endif
        </div>

        <hr class="divider-solid">

        <div class="title">رسید پرداخت لابراتوار #{{ $payment->id }}</div>

        <hr class="divider">

        {{-- Laboratory / order info --}}
        <div class="row">
            <span class="label">لابراتوار:</span>
            <span>{{ $payment->laboratory?->name ?? '—' }}</span>
        </div>
        <div class="row">
            <span class="label">مریض:</span>
            <span>{{ trim(($patient->full_name ?? '—').' '.($patient->surname ?? '')) }}</span>
        </div>
        <div class="row">
            <span class="label">طریقه پرداخت:</span>
            <span>{{ $payment->payment_method ?? '—' }}</span>
        </div>
        <div class="row">
            <span class="label">تاریخ:</span>
            <span class="amount">{{ $payment->payment_date?->format('Y-m-d') ?? '—' }}</span>
        </div>

        <hr class="divider">

        {{-- Paid amount highlight --}}
        <div class="paid-amount">
            مبلغ این پرداخت: {{ number_format((float) $payment->amount, 0) }} {{ $currency }}
        </div>

        {{-- Order totals --}}
        <div class="row">
            <span>مجموع سفارش:</span>
            <span class="amount">{{ number_format((float) ($order->total_amount ?? 0), 0) }} {{ $currency }}</span>
        </div>
        <div class="row">
            <span>مجموع پرداخت‌شده:</span>
            <span class="amount">{{ number_format($paid, 0) }} {{ $currency }}</span>
        </div>
        <div class="row total-row">
            <span>باقی‌مانده:</span>
            <span class="amount">{{ number_format($balance, 0) }} {{ $currency }}</span>
        </div>

        {{-- Status stamp --}}
        <div class="status {{ $statusClass }}">
            @if($statusClass === 'paid')
                تصفیه شده — PAID
            @elseif($statusClass === 'partial')
                قسماً پرداخت شده — PARTIAL
            @else
                پرداخت نشده — UNPAID
            @endif
        </div>

        {{-- Notes --}}
        @if($payment->notes)
            <div class="notes"><strong>یادداشت:</strong> {{ $payment->notes }}</div>
        @endif

        <hr class="divider">

        {{-- Footer --}}
        <div class="footer">
            @if($clinic?->footer_note)
                <div>{{ $clinic->footer_note }}</div>
            @endif
            <div class="meta">چاپ: {{ now()->format('Y-m-d H:i:s') }}</div>
        </div>
    </div>

    <script>
        // Open the print dialog automatically once the receipt has rendered.
        window.addEventListener('load', function () {
            setTimeout(function () { window.print(); }, 300);
        });
    </script>
</body>
</html>
