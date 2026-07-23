import { router } from '@inertiajs/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { toEnglishDigits } from '@/lib/persian-digits';
import { cn } from '@/lib/utils';
import { BLEEDING_ACCENT_CLASS, PERIO_ROW, pocketDepthClass } from '../types';
import type { PerioToothData } from '../types';

type NumericField =
    | 'pocket_depths_buccal'
    | 'pocket_depths_lingual'
    | 'recession_buccal'
    | 'recession_lingual';

type BleedField = 'bleeding_buccal' | 'bleeding_lingual';

/** Parse a cell value: normalize Persian/Arabic digits, clamp 0–15. */
function parseCell(raw: string, max = 15): number {
    const digits = toEnglishDigits(raw).replace(/[^0-9]/g, '');

    if (digits === '') {
        return 0;
    }

    return Math.max(0, Math.min(max, parseInt(digits, 10)));
}

function cloneTooth(data: PerioToothData): PerioToothData {
    return {
        pocket_depths_buccal: [...data.pocket_depths_buccal],
        pocket_depths_lingual: [...data.pocket_depths_lingual],
        bleeding_buccal: [...data.bleeding_buccal],
        bleeding_lingual: [...data.bleeding_lingual],
        recession_buccal: [...data.recession_buccal],
        recession_lingual: [...data.recession_lingual],
        mobility: data.mobility,
        furcation: data.furcation,
    };
}

const SITES = [0, 1, 2] as const;

interface PerioToothColumnProps {
    chartId: number;
    toothNumber: string;
    arch: 'upper' | 'lower';
    /** First tooth after the arch midline gets a stronger separator. */
    midline: boolean;
    canEdit: boolean;
    initial: PerioToothData;
    /** Notifies the tab so summary stats stay fresh after a save. */
    onSaved?: (toothNumber: string, data: PerioToothData) => void;
}

/**
 * One tooth's column of the periodontal spreadsheet grid:
 * 3+3 pocket-depth inputs (live color coded), 3+3 bleeding checkboxes,
 * 3+3 recession inputs, mobility + furcation selects, and a per-tooth
 * Save button that appears once the data changed.
 */
export function PerioToothColumn({
    chartId,
    toothNumber,
    arch,
    midline,
    canEdit,
    initial,
    onSaved,
}: PerioToothColumnProps) {
    const { t } = useTranslation();

    const [data, setData] = useState<PerioToothData>(() => cloneTooth(initial));
    const [changed, setChanged] = useState(false);
    const [saving, setSaving] = useState(false);

    const setNumeric = (field: NumericField, site: number, raw: string) => {
        const value = parseCell(raw);
        setData((prev) => {
            const next = cloneTooth(prev);
            next[field][site] = value;

            return next;
        });
        setChanged(true);
    };

    const setBleeding = (field: BleedField, site: number, checked: boolean) => {
        setData((prev) => {
            const next = cloneTooth(prev);
            next[field][site] = checked;

            return next;
        });
        setChanged(true);
    };

    const setScalar = (field: 'mobility' | 'furcation', raw: string) => {
        const value = parseCell(raw, 3);
        setData((prev) => ({ ...prev, [field]: value }));
        setChanged(true);
    };

    const save = () => {
        setSaving(true);
        router.post(
            `/perio-charts/${chartId}/tooth`,
            {
                tooth_number: toothNumber,
                pocket_depths_buccal: data.pocket_depths_buccal,
                pocket_depths_lingual: data.pocket_depths_lingual,
                bleeding_buccal: data.bleeding_buccal,
                bleeding_lingual: data.bleeding_lingual,
                recession_buccal: data.recession_buccal,
                recession_lingual: data.recession_lingual,
                mobility: data.mobility,
                furcation: data.furcation,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setChanged(false);
                    onSaved?.(toothNumber, cloneTooth(data));
                    toast.success(`${t('perio.toothSaved')} — ${toothNumber}`);
                },
                onError: () => toast.error(t('perio.saveFailed')),
                onFinish: () => setSaving(false),
            },
        );
    };

    const numericRow = (
        field: NumericField,
        rowHeight: string,
        colored: boolean,
        extra?: string,
    ) => (
        <div
            className={cn(
                rowHeight,
                'flex items-center justify-center gap-0.5 border-b border-border/40 px-0.5',
                extra,
            )}
        >
            {SITES.map((site) => (
                <input
                    key={site}
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    disabled={!canEdit}
                    value={String(data[field][site] ?? 0)}
                    onChange={(e) => setNumeric(field, site, e.target.value)}
                    onFocus={(e) => e.target.select()}
                    className={cn(
                        'h-5 w-5 rounded text-center text-[10px] transition-colors outline-none focus:ring-1 focus:ring-blue-400 disabled:cursor-not-allowed disabled:opacity-60',
                        colored
                            ? cn(
                                  'border-0 font-bold',
                                  pocketDepthClass(data[field][site] ?? 0),
                              )
                            : 'border border-border/60 bg-background font-medium text-foreground',
                    )}
                />
            ))}
        </div>
    );

    const bleedRow = (field: BleedField) => (
        <div
            className={cn(
                PERIO_ROW.bleed,
                'flex items-center justify-center gap-1 border-b border-border/40 px-0.5',
            )}
        >
            {SITES.map((site) => (
                <input
                    key={site}
                    type="checkbox"
                    disabled={!canEdit}
                    checked={data[field][site] ?? false}
                    onChange={(e) => setBleeding(field, site, e.target.checked)}
                    className={cn(
                        'size-3 cursor-pointer rounded disabled:cursor-not-allowed',
                        data[field][site] ? BLEEDING_ACCENT_CLASS : '',
                    )}
                />
            ))}
        </div>
    );

    const scalarRow = (
        field: 'mobility' | 'furcation',
        rowHeight: string,
        labels: string[],
        isLast = false,
    ) => (
        <div
            className={cn(
                rowHeight,
                'flex items-center justify-center px-0.5',
                !isLast && 'border-b border-border/40',
            )}
        >
            <select
                disabled={!canEdit}
                value={String(data[field])}
                onChange={(e) => setScalar(field, e.target.value)}
                className="h-5 w-full rounded border border-border/60 bg-background text-center text-[10px] text-foreground outline-none focus:ring-1 focus:ring-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
                {labels.map((label, value) => (
                    <option key={value} value={String(value)}>
                        {label}
                    </option>
                ))}
            </select>
        </div>
    );

    return (
        <div
            className={cn(
                'w-[76px] flex-shrink-0 text-center text-xs',
                midline
                    ? 'border-l-2 border-blue-300 dark:border-blue-600'
                    : 'border-l border-border/40',
            )}
        >
            {/* Buccal pocket depths (distal / mid / mesial) */}
            {numericRow(
                'pocket_depths_buccal',
                PERIO_ROW.pd,
                true,
                'bg-muted/40',
            )}

            {/* Bleeding buccal */}
            {bleedRow('bleeding_buccal')}

            {/* Recession buccal */}
            {numericRow('recession_buccal', PERIO_ROW.recession, false)}

            {/* Tooth number + per-tooth save */}
            <div
                className={cn(
                    PERIO_ROW.tooth,
                    'flex flex-col items-center justify-center border-b-2 border-border',
                    arch === 'upper'
                        ? 'bg-blue-50 dark:bg-blue-900/20'
                        : 'bg-orange-50 dark:bg-orange-900/20',
                )}
            >
                <span className="text-xs font-bold text-foreground">
                    {toothNumber}
                </span>
                {canEdit && changed && (
                    <button
                        type="button"
                        onClick={save}
                        disabled={saving}
                        className="mt-0.5 rounded bg-emerald-500 px-1 py-0.5 text-[9px] leading-none text-white transition-colors hover:bg-emerald-600 disabled:opacity-60"
                    >
                        {t('perio.saveTooth')}
                    </button>
                )}
            </div>

            {/* Recession lingual / palatal */}
            {numericRow('recession_lingual', PERIO_ROW.recession, false)}

            {/* Bleeding lingual / palatal */}
            {bleedRow('bleeding_lingual')}

            {/* Lingual / palatal pocket depths */}
            {numericRow(
                'pocket_depths_lingual',
                PERIO_ROW.pd,
                true,
                'bg-muted/40',
            )}

            {/* Mobility (0–3) */}
            {scalarRow('mobility', PERIO_ROW.mobility, ['0', '1', '2', '3'])}

            {/* Furcation (0, I, II, III) */}
            {scalarRow(
                'furcation',
                PERIO_ROW.furcation,
                ['0', 'I', 'II', 'III'],
                true,
            )}
        </div>
    );
}

export default PerioToothColumn;
