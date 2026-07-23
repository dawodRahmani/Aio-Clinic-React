import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

const languages = [
    { code: 'da', label: 'دری' },
    { code: 'pa', label: 'پښتو' },
    { code: 'en', label: 'EN' },
];

export function LanguageSwitcher() {
    const { i18n } = useTranslation();

    const switchLanguage = (langCode: string) => {
        // `<html dir>`/`lang` are synced centrally by i18n's `languageChanged`
        // handler (see i18n/index.ts), so we only change + persist here.
        i18n.changeLanguage(langCode);
        localStorage.setItem('language', langCode);
    };

    return (
        <div className="flex gap-1 rounded-lg border border-border/50 bg-background/80 p-1 backdrop-blur-sm">
            {languages.map((lang) => (
                <Button
                    key={lang.code}
                    variant={i18n.language === lang.code ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => switchLanguage(lang.code)}
                    className={`h-7 px-3 text-xs ${
                        i18n.language === lang.code
                            ? 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700'
                            : 'hover:bg-muted'
                    }`}
                >
                    {lang.label}
                </Button>
            ))}
        </div>
    );
}
