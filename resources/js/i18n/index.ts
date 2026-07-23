import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { applyDocumentDirection } from '@/lib/direction';
import da from './locales/da/translation.json';
import en from './locales/en/translation.json';
import pa from './locales/pa/translation.json';

const savedLanguage =
    typeof window !== 'undefined'
        ? localStorage.getItem('language') || 'da'
        : 'da';

i18n.use(initReactI18next).init({
    resources: {
        da: { translation: da },
        en: { translation: en },
        pa: { translation: pa },
    },
    lng: savedLanguage,
    fallbackLng: 'da',
    interpolation: {
        escapeValue: false,
    },
});

// Direction follows the language: apply it now and on every change so the
// whole app (and all Radix primitives) stays in sync — not just `<html dir>`
// from the server, which can't know the client's saved language.
applyDocumentDirection(i18n.language);
i18n.on('languageChanged', applyDocumentDirection);

export default i18n;
