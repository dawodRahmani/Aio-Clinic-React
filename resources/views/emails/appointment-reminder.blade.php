<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
    <meta charset="utf-8">
    <title>یادآوری وقت ملاقات</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Tahoma,'Segoe UI',sans-serif;direction:rtl;text-align:right;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 0;">
        <tr>
            <td align="center">
                <table role="presentation" width="520" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;">
                    <tr>
                        <td style="background:#0f766e;color:#ffffff;padding:20px 24px;font-size:18px;font-weight:bold;">
                            {{ $clinicName }}
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:24px;color:#1f2937;font-size:14px;line-height:2;">
                            <p style="margin:0 0 12px;">{{ $patientName }} گرامی، سلام</p>
                            <p style="margin:0 0 16px;">این یک یادآوری برای وقت ملاقات شما است:</p>
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdfa;border-radius:6px;padding:8px;">
                                <tr>
                                    <td style="padding:8px 16px;font-size:14px;">
                                        <strong>تاریخ:</strong> {{ $date }}<br>
                                        <strong>ساعت:</strong> {{ $time }}<br>
                                        @if ($doctorName)
                                            <strong>داکتر:</strong> {{ $doctorName }}<br>
                                        @endif
                                    </td>
                                </tr>
                            </table>
                            <p style="margin:16px 0 0;">لطفاً چند دقیقه پیش از وقت تعیین‌شده در کلینیک حاضر باشید. در صورت نیاز به تغییر وقت، با ما به تماس شوید.</p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:16px 24px;background:#f9fafb;color:#6b7280;font-size:12px;">
                            {{ $clinicName }} — با تشکر از اعتماد شما
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
