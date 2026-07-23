import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { DentalToothData, Dentition } from '../types';
import { FDI_LAYOUTS, getToothFillClasses } from '../types';

interface OdontogramProps {
    teeth: Record<string, DentalToothData>;
    selectedTooth: string | null;
    onSelectTooth: (tooth: string) => void;
}

interface ToothButtonProps {
    number: string;
    arch: 'upper' | 'lower';
    fillClasses: string;
    selected: boolean;
    onSelect: () => void;
    title: string;
}

function ToothButton({
    number,
    arch,
    fillClasses,
    selected,
    onSelect,
    title,
}: ToothButtonProps) {
    const label = (
        <span className="text-[10px] leading-none text-muted-foreground">
            {number}
        </span>
    );

    return (
        <div className="flex flex-shrink-0 flex-col items-center gap-0.5">
            {arch === 'lower' && label}
            <button
                type="button"
                onClick={onSelect}
                title={title}
                aria-pressed={selected}
                className={cn(
                    'flex h-10 w-8 items-center justify-center text-xs font-bold transition-all',
                    arch === 'upper' ? 'rounded-t-full' : 'rounded-b-full',
                    fillClasses,
                    selected
                        ? 'scale-110 ring-2 ring-primary ring-offset-1 ring-offset-background'
                        : 'hover:scale-105',
                )}
            />
            {arch === 'upper' && label}
        </div>
    );
}

/**
 * Editable odontogram: Adult/Primary dentition toggle + upper and lower
 * arches of FDI-numbered tooth buttons. A tooth's fill colour reflects its
 * dominant condition. The chart body is always `dir="ltr"` so the anatomical
 * layout never flips in RTL locales.
 */
export function Odontogram({
    teeth,
    selectedTooth,
    onSelectTooth,
}: OdontogramProps) {
    const { t } = useTranslation();
    const [dentition, setDentition] = useState<Dentition>('adult');

    const layout = FDI_LAYOUTS[dentition];

    const renderTooth = (number: string, arch: 'upper' | 'lower') => (
        <ToothButton
            key={number}
            number={number}
            arch={arch}
            fillClasses={getToothFillClasses(teeth[number]?.conditions)}
            selected={selectedTooth === number}
            onSelect={() => onSelectTooth(number)}
            title={t('dental_chart.tooth_title', { number })}
        />
    );

    const midlineDivider = (arch: 'upper' | 'lower') => (
        <div
            className={cn(
                'mx-1 h-12 w-px flex-shrink-0 bg-border',
                arch === 'upper' ? 'mb-4 self-end' : 'mt-4 self-start',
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
            {/* Header row: dentition toggle + hint */}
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
                    {t('dental_chart.click_hint')}
                </p>
            </div>

            {/* Chart card — anatomical layout, never flipped in RTL */}
            <div
                dir="ltr"
                className="rounded-xl border border-border/50 bg-card p-4 shadow-sm"
            >
                <div className="mb-2 text-center">
                    <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                        {t('dental_chart.upper_arch')}
                    </span>
                </div>

                {/* Upper arch */}
                <div className="mb-1 flex items-end justify-center gap-0.5 overflow-x-auto">
                    {layout.upper.right.map((n) => renderTooth(n, 'upper'))}
                    {midlineDivider('upper')}
                    {layout.upper.left.map((n) => renderTooth(n, 'upper'))}
                </div>

                {/* Horizontal midline */}
                <div className="relative my-3 border-t-2 border-dashed border-border">
                    <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-card px-2 text-[10px] tracking-widest text-muted-foreground uppercase">
                        {t('dental_chart.midline')}
                    </span>
                </div>

                {/* Lower arch */}
                <div className="mt-1 flex items-start justify-center gap-0.5 overflow-x-auto">
                    {layout.lower.right.map((n) => renderTooth(n, 'lower'))}
                    {midlineDivider('lower')}
                    {layout.lower.left.map((n) => renderTooth(n, 'lower'))}
                </div>

                <div className="mt-2 text-center">
                    <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                        {t('dental_chart.lower_arch')}
                    </span>
                </div>
            </div>
        </div>
    );
}

export default Odontogram;
