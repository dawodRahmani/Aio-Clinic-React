/**
 * Digit normalization helpers for RTL number handling.
 * `toEnglishDigits` maps Persian (U+06F0..U+06F9) and Arabic-Indic
 * (U+0660..U+0669) digits to ASCII 0-9 — useful before parsing user input.
 * `toPersianDigits` renders ASCII digits as Persian for display.
 */

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

/** Convert Persian/Arabic-Indic digits in a string to English (ASCII) digits */
export function toEnglishDigits(input: string): string {
    return input.replace(/[۰-۹٠-٩]/g, (ch) => {
        const code = ch.charCodeAt(0);
        // Persian: U+06F0..U+06F9, Arabic-Indic: U+0660..U+0669
        const base = code >= 0x06f0 ? 0x06f0 : 0x0660;

        return String(code - base);
    });
}

/** Convert English (ASCII) digits in a string or number to Persian digits */
export function toPersianDigits(input: string | number): string {
    return String(input).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]);
}
