<?php

namespace App\Support;

use Carbon\CarbonInterface;

/**
 * Dependency-free Gregorian ↔ Shamsi (Jalali) date utilities.
 *
 * Stored dates stay Gregorian; these helpers convert for display and for
 * Shamsi-month payroll/attendance ranges. The conversion mirrors
 * resources/js/lib/date.ts so PHP and JS agree on the same Shamsi date.
 */
class ShamsiDate
{
    public const DARI_MONTHS = [
        'حمل', 'ثور', 'جوزا', 'سرطان', 'اسد', 'سنبله',
        'میزان', 'عقرب', 'قوس', 'جدی', 'دلو', 'حوت',
    ];

    /**
     * Format a date for display honouring the clinic calendar type
     * ('shamsi' → converted "YYYY/MM/DD", anything else → "Y-m-d").
     */
    public static function format(mixed $date, ?string $calendarType = null): string
    {
        if (empty($date)) {
            return '';
        }

        $dateString = $date instanceof \DateTimeInterface
            ? $date->format('Y-m-d')
            : (string) $date;

        if ($calendarType === 'shamsi') {
            return self::toShamsi($dateString) ?? $dateString;
        }

        return $dateString;
    }

    /** Convert a "Y-m-d" Gregorian date string to "YYYY/MM/DD" Shamsi. */
    public static function toShamsi(string $date): ?string
    {
        $parts = explode('-', substr($date, 0, 10));
        if (count($parts) !== 3) {
            return null;
        }

        [$gy, $gm, $gd] = array_map('intval', $parts);
        if ($gy < 1 || $gm < 1 || $gm > 12 || $gd < 1 || $gd > 31) {
            return null;
        }

        [$jy, $jm, $jd] = self::gregorianToJalali($gy, $gm, $gd);

        return sprintf('%04d/%02d/%02d', $jy, $jm, $jd);
    }

    /**
     * Classic integer algorithm (civil Jalali calendar).
     *
     * @return array{0:int,1:int,2:int} [year, month, day]
     */
    public static function gregorianToJalali(int $gy, int $gm, int $gd): array
    {
        $gDaysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
        $jDaysInMonth = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29];

        $gy2 = $gy - 1600;
        $gm2 = $gm - 1;
        $gd2 = $gd - 1;

        $gDayNo = 365 * $gy2
            + intdiv($gy2 + 3, 4)
            - intdiv($gy2 + 99, 100)
            + intdiv($gy2 + 399, 400);

        for ($i = 0; $i < $gm2; $i++) {
            $gDayNo += $gDaysInMonth[$i];
        }

        $isGregorianLeap = ($gy % 4 === 0 && $gy % 100 !== 0) || $gy % 400 === 0;
        if ($gm2 > 1 && $isGregorianLeap) {
            $gDayNo++;
        }

        $gDayNo += $gd2;

        $jDayNo = $gDayNo - 79;

        $jNp = intdiv($jDayNo, 12053); // 12053 = 365*33 + 32/4
        $jDayNo %= 12053;

        $jy = 979 + 33 * $jNp + 4 * intdiv($jDayNo, 1461); // 1461 = 365*4 + 1
        $jDayNo %= 1461;

        if ($jDayNo >= 366) {
            $jy += intdiv($jDayNo - 1, 365);
            $jDayNo = ($jDayNo - 1) % 365;
        }

        for ($i = 0; $i < 11 && $jDayNo >= $jDaysInMonth[$i]; $i++) {
            $jDayNo -= $jDaysInMonth[$i];
        }

        return [$jy, $i + 1, $jDayNo + 1];
    }

    /** Today's Shamsi year-month as "YYYY-MM". */
    public static function currentYm(): string
    {
        $n = now();
        [$jy, $jm] = self::gregorianToJalali((int) $n->year, (int) $n->month, (int) $n->day);

        return $jy.'-'.str_pad((string) $jm, 2, '0', STR_PAD_LEFT);
    }

    /** Convert a Gregorian "YYYY-MM" string to a Shamsi "YYYY-MM" string (uses day 1). */
    public static function gregorianYmToShamsi(string $ym): string
    {
        [$y, $m] = array_pad(explode('-', $ym), 2, null);
        if (! $y || ! $m) {
            return $ym;
        }
        [$jy, $jm] = self::gregorianToJalali((int) $y, (int) $m, 1);

        return $jy.'-'.str_pad((string) $jm, 2, '0', STR_PAD_LEFT);
    }

    /**
     * Format a "YYYY-MM" string as a human-readable Dari label like "حوت ۱۴۰۴".
     *
     * Auto-detects format: years ≥ 1500 are treated as Gregorian and converted
     * first. This way legacy rows stored in Gregorian still render correctly
     * alongside new rows stored in Shamsi.
     */
    public static function formatMonthLabel(?string $ym): string
    {
        if (! $ym || ! preg_match('/^(\d{4})-(\d{2})$/', $ym, $mm)) {
            return $ym ?? '';
        }

        $year = (int) $mm[1];
        $month = (int) $mm[2];

        if ($year >= 1500) {
            [$jy, $jm] = self::gregorianToJalali($year, $month, 1);
            $year = $jy;
            $month = $jm;
        }

        if ($month < 1 || $month > 12) {
            return $ym;
        }

        return self::DARI_MONTHS[$month - 1].' '.$year;
    }

    /**
     * Number of days in a given Shamsi month. Months 1-6 = 31 days,
     * months 7-11 = 30 days, month 12 = 29 (30 in leap years).
     */
    public static function daysInMonth(int $jy, int $jm): int
    {
        if ($jm >= 1 && $jm <= 6) {
            return 31;
        }
        if ($jm >= 7 && $jm <= 11) {
            return 30;
        }
        // Esfand (month 12) — 30 days on leap year, 29 otherwise, per the
        // 33-year cycle.
        $cycle = (($jy - 979) % 33 + 33) % 33;
        $leaps = [1, 5, 9, 13, 17, 22, 26, 30];

        return in_array($cycle, $leaps, true) ? 30 : 29;
    }

    /**
     * Convert a Carbon Gregorian date to a Shamsi [jy, jm, jd] tuple.
     *
     * @return array{0:int,1:int,2:int}
     */
    public static function toJalali(CarbonInterface $date): array
    {
        return self::gregorianToJalali((int) $date->year, (int) $date->month, (int) $date->day);
    }

    /**
     * Convert Jalali (year, month 1-12, day) → [gy, gm, gd] Gregorian.
     *
     * @return array{0:int,1:int,2:int}
     */
    public static function jalaliToGregorian(int $jy, int $jm, int $jd): array
    {
        $jy -= 979;
        $jm -= 1;
        $jd -= 1;

        $jDayNo = 365 * $jy + intdiv($jy, 33) * 8 + intdiv($jy % 33 + 3, 4);
        for ($i = 0; $i < $jm; $i++) {
            $jDayNo += ($i < 6) ? 31 : 30;
        }
        $jDayNo += $jd;

        $gDayNo = $jDayNo + 79;

        $gy = 1600 + 400 * intdiv($gDayNo, 146097);
        $gDayNo %= 146097;

        $leap = true;
        if ($gDayNo >= 36525) {
            $gDayNo--;
            $gy += 100 * intdiv($gDayNo, 36524);
            $gDayNo %= 36524;
            if ($gDayNo >= 365) {
                $gDayNo++;
            } else {
                $leap = false;
            }
        }

        $gy += 4 * intdiv($gDayNo, 1461);
        $gDayNo %= 1461;

        if ($gDayNo >= 366) {
            $leap = false;
            $gDayNo--;
            $gy += intdiv($gDayNo, 365);
            $gDayNo %= 365;
        }

        $gMonthDays = [31, ($leap ? 29 : 28), 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
        $gm = 0;
        for (; $gm < 11 && $gDayNo >= $gMonthDays[$gm]; $gm++) {
            $gDayNo -= $gMonthDays[$gm];
        }

        return [$gy, $gm + 1, $gDayNo + 1];
    }

    /**
     * Return the Gregorian date range [start, end] ("YYYY-MM-DD") for a given
     * Shamsi month string "YYYY-MM".
     *
     * @return array{0:string,1:string}
     */
    public static function gregorianRangeForShamsiMonth(string $shamsiMonth): array
    {
        if (! preg_match('/^(\d{4})-(\d{2})$/', $shamsiMonth, $m)) {
            $today = date('Y-m-d');

            return [$today, $today];
        }

        $jy = (int) $m[1];
        $jm = (int) $m[2];
        $daysInMonth = self::daysInMonth($jy, $jm);

        [$gy1, $gm1, $gd1] = self::jalaliToGregorian($jy, $jm, 1);
        [$gy2, $gm2, $gd2] = self::jalaliToGregorian($jy, $jm, $daysInMonth);

        return [
            sprintf('%04d-%02d-%02d', $gy1, $gm1, $gd1),
            sprintf('%04d-%02d-%02d', $gy2, $gm2, $gd2),
        ];
    }

    /** Format a Carbon instance as a Shamsi date "YYYY/MM/DD". */
    public static function formatDate(?CarbonInterface $date): string
    {
        if (! $date) {
            return '—';
        }
        [$jy, $jm, $jd] = self::gregorianToJalali((int) $date->year, (int) $date->month, (int) $date->day);

        return $jy.'/'.str_pad((string) $jm, 2, '0', STR_PAD_LEFT).'/'.str_pad((string) $jd, 2, '0', STR_PAD_LEFT);
    }
}
