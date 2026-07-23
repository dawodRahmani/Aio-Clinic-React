import { useTranslation } from 'react-i18next';
import { toEnglishDigits } from '@/lib/persian-digits';
import type { Vitals } from '../../types';
import type { PaperTheme } from './rx-paper';

interface VitalsFieldsProps {
    vitals: Vitals;
    onChange: (key: keyof Vitals, value: string) => void;
    theme: PaperTheme;
}

/** Paper-side labels are standard medical abbreviations (part of the Rx design). */
const VITAL_ROWS: { key: keyof Vitals; label: string }[] = [
    { key: 'bp', label: 'BP' },
    { key: 'pr', label: 'PR' },
    { key: 'rr', label: 'RR' },
    { key: 'temp', label: 'Temp' },
    { key: 'spo2', label: 'SpO2' },
    { key: 'weight', label: 'Wt' },
    { key: 'height', label: 'Ht' },
];

/** Vital signs block in the paper sidebar (BP/PR/RR/Temp/SpO2/Wt/Ht). */
export function VitalsFields({ vitals, onChange, theme }: VitalsFieldsProps) {
    const { t } = useTranslation();

    return (
        <div className="mb-3">
            <div
                className="mb-1 pb-0.5 text-[11px] font-extrabold"
                style={{
                    color: theme.accent,
                    borderBottom: `1.5px solid ${theme.accent}`,
                }}
            >
                {t('prescription.vitalSigns')}
            </div>

            {VITAL_ROWS.map(({ key, label }) => (
                <div key={key} className="mb-1 flex items-baseline gap-1.5">
                    <span className="w-10 text-[10px] font-bold text-slate-600">
                        {label}
                    </span>
                    <input
                        type="text"
                        value={vitals[key]}
                        onChange={(e) =>
                            // Persian/Arabic digits → ASCII; values like
                            // "120/80" or "37.5" stay free-form.
                            onChange(key, toEnglishDigits(e.target.value))
                        }
                        dir="ltr"
                        className="min-w-0 flex-1 border-0 border-b border-slate-300 bg-transparent p-0 px-1 text-xs text-slate-800 outline-none focus:ring-0"
                        style={{ borderBottomColor: undefined }}
                        onFocus={(e) =>
                            (e.currentTarget.style.borderBottomColor =
                                theme.accent)
                        }
                        onBlur={(e) =>
                            (e.currentTarget.style.borderBottomColor = '')
                        }
                    />
                </div>
            ))}
        </div>
    );
}
