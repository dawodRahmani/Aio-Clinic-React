@php
    /** A4 expense report (ported from DCMIS livewire/expense-report). */
    $rangeParts = [];
    if ($dateFrom) {
        $rangeParts[] = \Carbon\Carbon::parse($dateFrom)->format('Y-m-d');
    }
    if ($dateTo) {
        $rangeParts[] = \Carbon\Carbon::parse($dateTo)->format('Y-m-d');
    }
    $rangeLabel = implode(' — ', $rangeParts);
    $totalAmount = (float) $expenses->sum('amount');
    $currency = 'AFG';

    $methodLabels = [
        'cash' => 'نقد',
        'credit_card' => 'کارت',
        'bank_transfer' => 'انتقال بانکی',
    ];
    $statusLabels = [
        'pending' => 'در انتظار',
        'approved' => 'تایید شده',
        'rejected' => 'رد شده',
    ];
@endphp
<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>راپور مصارف</title>
    <style>
        @page { size: A4; margin: 12mm; }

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

        .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 24px; margin-bottom: 14px; }
        .info-row { display: flex; gap: 8px; }
        .info-label { color: #6b7280; min-width: 90px; }
        .info-value { font-weight: 600; }

        table.expenses { width: 100%; border-collapse: collapse; }
        table.expenses th, table.expenses td {
            border: 1px solid #e5e7eb;
            padding: 7px 10px;
            text-align: start;
        }
        table.expenses th { background: #f9fafb; font-size: 12px; }
        .amount { font-family: 'Courier New', monospace; font-weight: 700; white-space: nowrap; direction: ltr; text-align: end; }
        .row-total { background: #f8f9fa; font-weight: bold; }

        .empty { text-align: center; padding: 40px; color: #718096; }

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
        <button class="print-btn" onclick="window.print()">🖨 چاپ راپور</button>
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
            </div>
            <div class="doc-title">
                <h1>راپور مصارف</h1>
                @if($rangeLabel)
                    <div class="clinic-meta" style="direction: ltr;">{{ $rangeLabel }}</div>
                @endif
                <div class="clinic-meta">تاریخ راپور: {{ now()->format('Y-m-d H:i') }}</div>
            </div>
        </div>

        @if($expenses->count())
            {{-- Date range + entries count --}}
            <div class="info-grid">
                @if($rangeLabel)
                    <div class="info-row">
                        <span class="info-label">محدوده تاریخ:</span>
                        <span class="info-value" style="direction: ltr;">{{ $rangeLabel }}</span>
                    </div>
                @endif
                <div class="info-row">
                    <span class="info-label">تعداد مصارف:</span>
                    <span class="info-value">{{ $expenses->count() }}</span>
                </div>
            </div>

            {{-- Expense table --}}
            <table class="expenses">
                <thead>
                    <tr>
                        <th style="width: 5%;">#</th>
                        <th style="width: 13%;">تاریخ</th>
                        <th style="width: 27%;">عنوان</th>
                        <th style="width: 19%;">کتگوری</th>
                        <th style="width: 13%;">طریقه پرداخت</th>
                        <th style="width: 10%;">حالت</th>
                        <th style="width: 13%; text-align:end;">مبلغ ({{ $currency }})</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach($expenses as $i => $expense)
                        <tr>
                            <td>{{ $i + 1 }}</td>
                            <td>{{ $expense->expense_date?->format('Y-m-d') }}</td>
                            <td>{{ $expense->title }}</td>
                            <td>{{ $expense->category?->label ?? $expense->type }}</td>
                            <td>{{ $methodLabels[$expense->payment_method] ?? $expense->payment_method }}</td>
                            <td>{{ $statusLabels[$expense->status] ?? $expense->status }}</td>
                            <td class="amount">{{ number_format((float) $expense->amount, 2) }}</td>
                        </tr>
                    @endforeach
                    <tr class="row-total">
                        <td colspan="6">مجموع مصارف</td>
                        <td class="amount">{{ number_format($totalAmount, 2) }}</td>
                    </tr>
                </tbody>
            </table>
        @else
            <div class="empty">
                <p>هیچ مصرفی در محدوده انتخاب شده یافت نشد.</p>
            </div>
        @endif

        <div class="footer">
            <div>ترتیب‌کننده: {{ auth()->user()->name ?? 'System' }}</div>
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
