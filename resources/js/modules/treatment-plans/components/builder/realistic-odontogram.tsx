import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { DentalToothData } from '@/modules/dental-chart/types';
import { RealisticTooth } from './realistic-tooth';
import { FDI_LAYOUTS } from './tooth-map';
import type { Dentition } from './tooth-map';

interface RealisticOdontogramProps {
    /** FDI → conditions (shared dental-chart data). */
    teeth: Record<string, DentalToothData>;
    /** FDI → number of planned procedures on that tooth. */
    procedureCounts: Record<string, number>;
    selectedTooth: string | null;
    onSelectTooth: (fdi: string) => void;
}

/**
 * The realistic-tooth odontogram at the centre of the treatment builder.
 * Adult / primary toggle, upper and lower arches, always `dir="ltr"` so the
 * anatomical left/right never flips in RTL locales. Clicking a tooth opens the
 * per-tooth editor panel in the parent.
 */
export function RealisticOdontogram({
    teeth,
    procedureCounts,
    selectedTooth,
    onSelectTooth,
}: RealisticOdontogramProps) {
    const { t } = useTranslation();
    const [dentition, setDentition] = useState<Dentition>('adult');

    const layout = FDI_LAYOUTS[dentition];

    const renderTooth = (fdi: string, showLabelBelow: boolean) => {
        const tooth = (
            <RealisticTooth
                fdi={fdi}
                conditions={teeth[fdi]?.conditions ?? []}
                procedureCount={procedureCounts[fdi] ?? 0}
                selected={selectedTooth === fdi}
                onClick={() => onSelectTooth(fdi)}
            />
        );

        const label = (
            <span className="text-[10px] leading-none text-muted-foreground">
                {fdi}
            </span>
        );

        return (
            <div
                key={fdi}
                className="flex flex-shrink-0 flex-col items-center gap-1"
            >
                {!showLabelBelow && label}
                {tooth}
                {showLabelBelow && label}
            </div>
        );
    };

    const midline = (arch: 'upper' | 'lower') => (
        <div
            className={cn(
                'mx-1.5 h-14 w-px flex-shrink-0 bg-border',
                arch === 'upper' ? 'self-end' : 'self-start',
            )}
        />
    );

    const dentitionButton = (value: Dentition, labelKey: string) => (
        <button
            type="button"
            onClick={() => setDentition(value)}
            className={cn(
                'px-4 py-1.5 text-sm font-medium transition-colors',
                value === 'primary' && 'border-s border-border',
                dentition === value
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-background text-foreground hover:bg-muted',
            )}
        >
            {t(labelKey)}
        </button>
    );

    return (
        <div className="space-y-3">
            {/* Toggle + hint */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">
                        {t('dental_chart.dentition')}
                    </span>
                    <div className="flex overflow-hidden rounded-md border border-border">
                        {dentitionButton('adult', 'dental_chart.adult')}
                        {dentitionButton('primary', 'dental_chart.primary')}
                    </div>
                </div>
                <p className="text-xs text-muted-foreground">
                    {t('treatment.clickToothHint')}
                </p>
            </div>

            <div
                dir="ltr"
                className="rounded-xl border border-border/50 bg-gradient-to-b from-muted/40 to-card p-2 shadow-sm"
            >
                {/* Single scroll wrapper; inner padding leaves room for the
                    hover-scale and the tooth badges so they never trip a
                    scrollbar when the chart already fits. */}
                <div className="overflow-x-auto">
                    <div className="mx-auto w-max px-4 py-4">
                        {/* Upper arch — labels above (roots point up) */}
                        <div className="mb-1 flex items-end">
                            {layout.upper.right.map((n) =>
                                renderTooth(n, false),
                            )}
                            {midline('upper')}
                            {layout.upper.left.map((n) =>
                                renderTooth(n, false),
                            )}
                        </div>

                        {/* Midline divider */}
                        <div className="relative my-2 border-t-2 border-dashed border-border/70">
                            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-card px-2 text-[10px] tracking-widest text-muted-foreground uppercase">
                                {t('dental_chart.midline')}
                            </span>
                        </div>

                        {/* Lower arch — labels below (roots point down) */}
                        <div className="mt-1 flex items-start">
                            {layout.lower.right.map((n) =>
                                renderTooth(n, true),
                            )}
                            {midline('lower')}
                            {layout.lower.left.map((n) => renderTooth(n, true))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default RealisticOdontogram;
