/**
 * Text-direction helpers. The app's direction follows the active UI language,
 * not a static `<html dir>` — Dari (da) and Pashto (pa) are RTL, English is LTR.
 */

/** Languages that render right-to-left. */
export const RTL_LANGUAGES = ['da', 'pa'] as const;

export type Direction = 'rtl' | 'ltr';

/** The writing direction for a given i18n language code (e.g. "da", "en-US"). */
export function directionForLanguage(language: string): Direction {
    const base = language.split('-')[0];

    return (RTL_LANGUAGES as readonly string[]).includes(base) ? 'rtl' : 'ltr';
}

/** Sync `<html dir>` + `<html lang>` to the active language (client only). */
export function applyDocumentDirection(language: string): void {
    if (typeof document === 'undefined') {
        return;
    }

    document.documentElement.dir = directionForLanguage(language);
    document.documentElement.lang = language;
}
