@php
    /** Ported from DCMIS resources/views/prescriptions/print.blade.php.
     *  A4 → single portrait sheet; A5 → prescription on the left half of an
     *  A4 landscape sheet with a blank half + cut line on the right. */
    $size = $template?->paper_size ?: 'A4';
    $isA5 = $size === 'A5';
    $paperWidth = $isA5 ? '148mm' : '210mm';
    $paperMin   = $isA5 ? '210mm' : '297mm';
@endphp
<!DOCTYPE html>
<html lang="{{ app()->getLocale() }}" dir="ltr">
<head>
    <meta charset="UTF-8">
    <title>Prescription #{{ $prescription->id }}</title>
    <style>
        @page {
            @if ($isA5)
            /* A4 landscape: two A5 copies sit side-by-side — fold/cut to separate */
            size: A4 landscape;
            @else
            size: A4 portrait;
            @endif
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
            font-family: 'Vazirmatn', 'Segoe UI', Tahoma, sans-serif;
            color: #1f2937;
            background: #f3f4f6;
        }

        .toolbar {
            position: fixed;
            top: 12px;
            left: 50%;
            transform: translateX(-50%);
            background: #1a2e24;
            color: #fff;
            padding: 8px 16px;
            border-radius: 999px;
            display: flex;
            gap: 8px;
            z-index: 1000;
            font-size: 13px;
            box-shadow: 0 6px 18px rgba(0,0,0,0.2);
            white-space: nowrap;
        }
        .toolbar button {
            background: #10b981;
            color: #fff;
            border: none;
            padding: 6px 14px;
            border-radius: 999px;
            cursor: pointer;
            font-weight: 600;
        }
        .toolbar button.secondary { background: transparent; border: 1px solid #c8ddd4; }

        @if ($isA5)
        /* ── A5 on A4 landscape: prescription left, blank right ── */
        #rx-wrapper {
            display: flex;
            width: fit-content;
            margin: 60px auto 24px;
            box-shadow: 0 8px 30px rgba(0,0,0,0.12);
        }
        .rx-copy {
            background: #fff;
            width: 148mm;
            min-height: 210mm;
            overflow: hidden;
        }
        .rx-separator {
            width: 2px;
            flex-shrink: 0;
            position: relative;
            background: repeating-linear-gradient(
                to bottom,
                #94a3b8 0px, #94a3b8 6px,
                transparent 6px, transparent 12px
            );
        }
        .cut-label {
            position: absolute;
            top: 8px;
            left: 50%;
            transform: translateX(-50%);
            font-size: 16px;
            color: #94a3b8;
        }
        .rx-blank {
            background: #f8fafc;
            width: 148mm;
            min-height: 210mm;
        }
        @else
        /* ── A4 single ── */
        #rx-paper {
            background: #fff;
            width: 100%;
            max-width: 210mm;
            min-height: 297mm;
            margin: 60px auto 24px;
            box-shadow: 0 8px 30px rgba(0,0,0,0.12);
            position: relative;
            overflow: hidden;
        }
        @endif

        @media print {
            html, body { background: #fff; margin: 0; padding: 0; }
            .toolbar { display: none !important; }

            @if ($isA5)
            /* A5 on A4 landscape: left = prescription, right = blank for reuse */
            #rx-wrapper {
                display: flex;
                width: 297mm;
                height: 210mm;
                margin: 0;
                box-shadow: none;
                overflow: hidden;
            }
            .rx-copy {
                width: 148mm;
                height: 210mm;
                min-height: 0;
                overflow: hidden;
            }
            .rx-separator {
                width: 1px;
                height: 210mm;
                background: none;
                border-left: 1px dashed #94a3b8;
            }
            .cut-label { display: none; }
            .rx-blank {
                flex: 1;
                height: 210mm;
                background: #fff;
            }
            /* Remove forced min-height from template inner divs */
            .rx-copy > div,
            .rx-copy .cc-wrap { min-height: 0 !important; }
            @else
            #rx-paper {
                box-shadow: none;
                margin: 0;
                width: 210mm;
                max-width: 210mm;
                min-height: 0;
                overflow: visible;
            }
            #rx-paper > div,
            #rx-paper .cc-wrap { min-height: 0 !important; }
            @endif
        }
    </style>
</head>
<body>
    <div class="toolbar">
        <button onclick="window.print()">Print</button>
        <button class="secondary" onclick="window.close()">Close</button>
    </div>

    @if ($isA5)
    {{-- A5 on A4 landscape: prescription on left, blank half on right.
         Cut along the dashed line — put the blank A5 back for the next print. --}}
    <div id="rx-wrapper">
        <div class="rx-copy">
            @include($innerView, ['prescription' => $prescription, 'template' => $template, 'clinic' => $clinic])
        </div>
        <div class="rx-separator">
            <span class="cut-label">✂</span>
        </div>
        <div class="rx-blank"></div>
    </div>
    @else
    <div id="rx-paper">
        @include($innerView, ['prescription' => $prescription, 'template' => $template, 'clinic' => $clinic])
    </div>
    @endif

    <script>
        window.addEventListener('load', function () {
            setTimeout(function () { window.print(); }, 350);
        });
    </script>
</body>
</html>
