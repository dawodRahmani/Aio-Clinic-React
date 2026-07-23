import { useTranslation } from 'react-i18next';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import type { Quadrant, TeethTreatment, TeethTreatments } from '../../types';

/** Teeth 1..8 counted from the midline outwards (FDI per-quadrant numbering). */
const TEETH = [1, 2, 3, 4, 5, 6, 7, 8] as const;

const TOWARD_MIDLINE = [...TEETH].reverse(); // 8..1
const AWAY_FROM_MIDLINE = TEETH; // 1..8

function getTreatments(
    teethTreatments: TeethTreatments,
    quadrant: Quadrant,
    tooth: number,
): TeethTreatment[] {
    return teethTreatments[quadrant]?.[String(tooth)] ?? [];
}

interface ToothTileProps {
    quadrant: Quadrant;
    tooth: number;
    treatments: TeethTreatment[];
}

/** A single read-only tooth tile; highlighted red + tooltip when treated. */
function ToothTile({ quadrant, tooth, treatments }: ToothTileProps) {
    const { t } = useTranslation();
    const hasTreatments = treatments.length > 0;

    const tile = (
        <div
            className={`flex h-16 w-10 flex-col items-center justify-center rounded-lg border-2 transition-all duration-200 sm:w-12 ${
                hasTreatments
                    ? 'border-red-500 bg-red-50 shadow-md dark:bg-red-900/30'
                    : 'border-border bg-card hover:border-muted-foreground/40'
            }`}
        >
            <span
                className={`text-xs font-bold ${
                    hasTreatments
                        ? 'text-red-700 dark:text-red-300'
                        : 'text-muted-foreground'
                }`}
            >
                {tooth}
            </span>
            {hasTreatments && (
                <div className="mt-1 size-2 rounded-full bg-red-500" />
            )}
        </div>
    );

    if (!hasTreatments) {
        return tile;
    }

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <button type="button" className="cursor-pointer">
                    {tile}
                </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs p-3">
                <div className="mb-1 font-semibold" dir="ltr">
                    {quadrant}-{tooth} — {t('treatment.treatments')}
                </div>
                <div className="space-y-1.5">
                    {treatments.map((treatment, index) => (
                        <div
                            key={index}
                            className="border-b border-primary-foreground/20 pb-1.5 last:border-b-0 last:pb-0"
                        >
                            <div className="font-medium">
                                {treatment.service_name}
                            </div>
                            <div className="opacity-80">
                                {treatment.final_price.toLocaleString()}{' '}
                                {t('common.currency')}
                            </div>
                            {treatment.note && (
                                <div className="text-[11px] opacity-70">
                                    {treatment.note}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </TooltipContent>
        </Tooltip>
    );
}

interface QuadrantRowProps {
    quadrant: Quadrant;
    label: string;
    teeth: readonly number[];
    teethTreatments: TeethTreatments;
}

function QuadrantRow({
    quadrant,
    label,
    teeth,
    teethTreatments,
}: QuadrantRowProps) {
    return (
        <div className="text-center">
            <h4 className="mb-3 text-sm font-medium text-muted-foreground">
                {label} ({quadrant})
            </h4>
            <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
                {teeth.map((tooth) => (
                    <ToothTile
                        key={tooth}
                        quadrant={quadrant}
                        tooth={tooth}
                        treatments={getTreatments(
                            teethTreatments,
                            quadrant,
                            tooth,
                        )}
                    />
                ))}
            </div>
        </div>
    );
}

interface OdontogramViewerProps {
    teethTreatments: TeethTreatments;
}

/**
 * Read-only odontogram: 4 quadrants of tooth tiles (Q1/Q2 upper, Q4/Q3
 * lower). Treated teeth are highlighted red with a hover tooltip listing each
 * treatment (service, price, note). The chart itself is a spatial diagram, so
 * it is rendered LTR regardless of the page direction.
 */
export function OdontogramViewer({ teethTreatments }: OdontogramViewerProps) {
    const { t } = useTranslation();

    return (
        <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
            <h2 className="mb-6 text-xl font-bold">
                {t('treatment.chart_title')}
            </h2>

            <TooltipProvider delayDuration={100}>
                <div dir="ltr" className="flex flex-col items-center space-y-8">
                    {/* Upper jaw: Q1 (patient's right) on the left, Q2 on the right */}
                    <div className="w-full max-w-4xl">
                        <h3 className="mb-4 text-center text-lg font-medium">
                            {t('treatment.upper_jaw')}
                        </h3>
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8">
                            <QuadrantRow
                                quadrant="Q1"
                                label={t('treatment.right_side')}
                                teeth={TOWARD_MIDLINE}
                                teethTreatments={teethTreatments}
                            />
                            <QuadrantRow
                                quadrant="Q2"
                                label={t('treatment.left_side')}
                                teeth={AWAY_FROM_MIDLINE}
                                teethTreatments={teethTreatments}
                            />
                        </div>
                    </div>

                    {/* Lower jaw: Q4 (patient's right) on the left, Q3 on the right */}
                    <div className="w-full max-w-4xl">
                        <h3 className="mb-4 text-center text-lg font-medium">
                            {t('treatment.lower_jaw')}
                        </h3>
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8">
                            <QuadrantRow
                                quadrant="Q4"
                                label={t('treatment.right_side')}
                                teeth={TOWARD_MIDLINE}
                                teethTreatments={teethTreatments}
                            />
                            <QuadrantRow
                                quadrant="Q3"
                                label={t('treatment.left_side')}
                                teeth={AWAY_FROM_MIDLINE}
                                teethTreatments={teethTreatments}
                            />
                        </div>
                    </div>
                </div>
            </TooltipProvider>

            {/* Legend */}
            <div className="mt-8 border-t border-border/60 pt-6">
                <h3 className="mb-3 text-sm font-medium text-muted-foreground">
                    {t('treatment.legend')}
                </h3>
                <div className="flex flex-wrap gap-4 text-sm">
                    <div className="flex items-center gap-2">
                        <div className="size-4 rounded border-2 border-border bg-card" />
                        <span className="text-muted-foreground">
                            {t('treatment.no_treatment_needed')}
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="size-4 rounded border-2 border-red-500 bg-red-50 dark:bg-red-900/30" />
                        <span className="text-muted-foreground">
                            {t('treatment.treatment_required')}
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="size-2 rounded-full bg-red-500" />
                        <span className="text-muted-foreground">
                            {t('treatment.hover_for_details')}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default OdontogramViewer;
