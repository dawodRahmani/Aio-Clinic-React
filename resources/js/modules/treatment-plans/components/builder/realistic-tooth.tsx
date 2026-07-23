import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { CONDITION_HEX, dominantCondition } from './condition-colors';
import { toothSvg, toothTransform } from './tooth-map';

interface RealisticToothProps {
    fdi: string;
    conditions: string[];
    procedureCount: number;
    selected: boolean;
    onClick: () => void;
}

/**
 * A single realistic tooth in the odontogram: the anatomical SVG (oriented per
 * FDI position), a status ring coloured by its dominant condition, a badge with
 * the number of planned procedures, and a faded / struck state when missing.
 */
export function RealisticTooth({
    fdi,
    conditions,
    procedureCount,
    selected,
    onClick,
}: RealisticToothProps) {
    const { t } = useTranslation();

    const dominant = dominantCondition(conditions);
    const ringColor = dominant ? CONDITION_HEX[dominant] : undefined;
    const isMissing =
        conditions.includes('missing') ||
        conditions.includes('extraction_needed');

    return (
        <button
            type="button"
            onClick={onClick}
            title={t('dental_chart.tooth_title', { number: fdi })}
            aria-pressed={selected}
            className={cn(
                'group relative flex h-[72px] w-11 items-center justify-center rounded-lg border-2 bg-background/60 p-0.5 transition-all',
                selected
                    ? 'scale-105 border-primary ring-2 ring-primary/40'
                    : 'border-transparent hover:scale-105 hover:border-border',
            )}
            style={
                !selected && ringColor ? { borderColor: ringColor } : undefined
            }
        >
            <img
                src={toothSvg(fdi)}
                alt=""
                draggable={false}
                className={cn(
                    'h-full w-auto select-none',
                    isMissing && 'opacity-30 grayscale',
                )}
                style={{ transform: toothTransform(fdi) }}
            />

            {/* Missing / extraction cross-out */}
            {isMissing && (
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-2xl font-bold text-red-500/70">
                    ✕
                </span>
            )}

            {/* Planned-procedure count badge */}
            {procedureCount > 0 && (
                <span className="absolute -end-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white shadow">
                    {procedureCount}
                </span>
            )}

            {/* Dominant-condition dot (when not the ring can't be seen) */}
            {dominant && (
                <span
                    className="absolute start-1/2 -bottom-1 size-2 -translate-x-1/2 rounded-full ring-1 ring-background"
                    style={{ backgroundColor: CONDITION_HEX[dominant] }}
                />
            )}
        </button>
    );
}

export default RealisticTooth;
