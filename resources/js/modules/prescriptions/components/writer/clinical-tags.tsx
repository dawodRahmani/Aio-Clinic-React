import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PaperTheme } from './rx-paper';

interface ClinicalTagsProps {
    title: string;
    /** All available terms for this category (from clinicalTerms). */
    options: string[];
    selected: string[];
    onChange: (next: string[]) => void;
    theme: PaperTheme;
    /** Diagnosis section also accepts free text (Enter to add). */
    allowFreeText?: boolean;
    freeTextPlaceholder?: string;
}

/**
 * Sidebar section on the paper: select-to-add list of clinical terms
 * with removable bullet entries (Symptoms / Lab findings / Diagnoses).
 */
export function ClinicalTags({
    title,
    options,
    selected,
    onChange,
    theme,
    allowFreeText = false,
    freeTextPlaceholder,
}: ClinicalTagsProps) {
    const { t } = useTranslation();
    const [freeText, setFreeText] = useState('');

    const available = options.filter((term) => !selected.includes(term));

    const add = (term: string) => {
        const trimmed = term.trim();

        if (!trimmed || selected.includes(trimmed)) {
            return;
        }

        onChange([...selected, trimmed]);
    };

    const remove = (term: string) => {
        onChange(selected.filter((item) => item !== term));
    };

    const handleFreeTextKeyDown = (
        event: React.KeyboardEvent<HTMLInputElement>,
    ) => {
        if (event.key !== 'Enter') {
            return;
        }

        event.preventDefault();
        add(freeText);
        setFreeText('');
    };

    return (
        <div className="mb-3">
            <div
                className="mb-1 pb-0.5 text-[11px] font-extrabold"
                style={{
                    color: theme.accent,
                    borderBottom: `1.5px solid ${theme.accent}`,
                }}
            >
                {title}
            </div>

            <select
                value=""
                onChange={(e) => {
                    if (e.target.value) {
                        add(e.target.value);
                    }
                }}
                className="w-full rounded border border-slate-300 bg-white py-1 text-xs outline-none focus:ring-0"
                style={{ color: theme.accent }}
            >
                <option value="">{t('prescription.selectPlaceholder')}</option>
                {available.map((term) => (
                    <option key={term} value={term}>
                        {term}
                    </option>
                ))}
            </select>

            {allowFreeText && (
                <input
                    type="text"
                    value={freeText}
                    onChange={(e) => setFreeText(e.target.value)}
                    onKeyDown={handleFreeTextKeyDown}
                    placeholder={
                        freeTextPlaceholder ??
                        t('prescription.typeDiagnosisPlaceholder')
                    }
                    className="mt-1 w-full rounded border border-slate-300 bg-white py-1 ps-1 text-xs outline-none focus:ring-0"
                    style={{ color: theme.accentLight }}
                />
            )}

            {selected.length > 0 && (
                <ul className="mt-1 list-none p-0 text-[10px]">
                    {selected.map((term) => (
                        <li
                            key={term}
                            className="mb-0.5 flex items-start gap-1"
                        >
                            <span
                                className="mt-0.5"
                                style={{ color: theme.accentLight }}
                            >
                                •
                            </span>
                            <span className="flex-1">{term}</span>
                            <button
                                type="button"
                                onClick={() => remove(term)}
                                className="cursor-pointer border-0 bg-transparent text-[10px] text-slate-300 hover:text-red-600"
                                aria-label={t('common.delete')}
                            >
                                ✕
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
