import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import {
    LOWER_TEETH,
    MIDLINE_TEETH,
    PERIO_ROW,
    UPPER_TEETH,
    blankToothData,
} from '../types';
import type { PerioToothData } from '../types';
import { PerioToothColumn } from './perio-tooth-column';

interface PerioGridProps {
    chartId: number;
    arch: 'upper' | 'lower';
    teeth: Record<string, PerioToothData>;
    canEdit: boolean;
    onToothSaved?: (toothNumber: string, data: PerioToothData) => void;
}

/**
 * One arch card of the periodontal chart: a fixed labels column plus one
 * PerioToothColumn per tooth (16 per arch, midline highlighted), horizontally
 * scrollable. The spatial grid is always LTR — tooth order is anatomical,
 * not textual.
 */
export function PerioGrid({
    chartId,
    arch,
    teeth,
    canEdit,
    onToothSaved,
}: PerioGridProps) {
    const { t } = useTranslation();

    const isUpper = arch === 'upper';
    const toothNumbers = isUpper ? UPPER_TEETH : LOWER_TEETH;

    const labelRow = (rowHeight: string, label: string, extra?: string) => (
        <div
            className={cn(
                rowHeight,
                'flex items-center border-b border-border/40 px-2',
                extra,
            )}
        >
            {label}
        </div>
    );

    return (
        <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
            {/* Card header */}
            <div className="flex items-center gap-2 border-b border-border/60 bg-muted/40 px-4 py-2">
                <span className="text-sm font-semibold text-foreground">
                    {isUpper ? t('perio.upperArch') : t('perio.lowerArch')}
                </span>
                <span className="text-xs text-muted-foreground" dir="ltr">
                    {isUpper ? '18–11 · 21–28' : '48–41 · 31–38'}
                </span>
            </div>

            {/* Spreadsheet grid — spatial, always LTR */}
            <div className="overflow-x-auto" dir="ltr">
                <div className="inline-flex min-w-full">
                    {/* Fixed labels column */}
                    <div className="w-28 flex-shrink-0 border-r border-border/60 text-start text-[11px] font-medium text-muted-foreground">
                        {labelRow(
                            PERIO_ROW.pd,
                            t('perio.buccalPd'),
                            'bg-muted/40',
                        )}
                        {labelRow(PERIO_ROW.bleed, t('perio.bleedB'))}
                        {labelRow(PERIO_ROW.recession, t('perio.recessionB'))}
                        <div
                            className={cn(
                                PERIO_ROW.tooth,
                                'flex items-center justify-center border-b-2 border-border px-2 font-semibold text-foreground',
                            )}
                        >
                            {t('perio.tooth')}
                        </div>
                        {labelRow(
                            PERIO_ROW.recession,
                            isUpper
                                ? t('perio.recessionP')
                                : t('perio.recessionL'),
                        )}
                        {labelRow(
                            PERIO_ROW.bleed,
                            isUpper ? t('perio.bleedP') : t('perio.bleedL'),
                        )}
                        {labelRow(
                            PERIO_ROW.pd,
                            isUpper
                                ? t('perio.palatalPd')
                                : t('perio.lingualPd'),
                            'bg-muted/40',
                        )}
                        {labelRow(PERIO_ROW.mobility, t('perio.mobility'))}
                        <div
                            className={cn(
                                PERIO_ROW.furcation,
                                'flex items-center px-2',
                            )}
                        >
                            {t('perio.furcation')}
                        </div>
                    </div>

                    {/* One column per tooth */}
                    {toothNumbers.map((toothNumber) => (
                        <PerioToothColumn
                            key={`${chartId}-${toothNumber}`}
                            chartId={chartId}
                            toothNumber={toothNumber}
                            arch={arch}
                            midline={MIDLINE_TEETH.includes(toothNumber)}
                            canEdit={canEdit}
                            initial={teeth[toothNumber] ?? blankToothData()}
                            onSaved={onToothSaved}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}

export default PerioGrid;
