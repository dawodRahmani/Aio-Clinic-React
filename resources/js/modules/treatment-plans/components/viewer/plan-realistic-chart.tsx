import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DentalToothData } from '@/modules/dental-chart/types';
import { RealisticOdontogram } from '@/modules/treatment-plans/components/builder/realistic-odontogram';
import { planKeyToFdi } from '@/modules/treatment-plans/components/builder/tooth-map';
import type { TeethTreatment, TeethTreatments } from '../../types';

interface PlanRealisticChartProps {
    teethTreatments: TeethTreatments;
    teeth: Record<string, DentalToothData>;
}

/**
 * Read-only realistic-tooth chart for the plan viewer — the same odontogram
 * used when creating a plan. Teeth are coloured by their charted condition and
 * badged with the number of planned procedures; selecting a tooth lists its
 * procedures below.
 */
export function PlanRealisticChart({
    teethTreatments,
    teeth,
}: PlanRealisticChartProps) {
    const { t } = useTranslation();
    const [selectedTooth, setSelectedTooth] = useState<string | null>(null);

    // Flatten { quadrant: { tooth: [...] } } into { fdi: [...] }.
    const treatmentsByFdi = useMemo(() => {
        const map: Record<string, TeethTreatment[]> = {};

        for (const [quadrant, teethMap] of Object.entries(teethTreatments)) {
            for (const [token, list] of Object.entries(teethMap)) {
                const fdi = planKeyToFdi(quadrant as never, token);
                map[fdi] = list;
            }
        }

        return map;
    }, [teethTreatments]);

    const procedureCounts = useMemo(() => {
        const counts: Record<string, number> = {};

        for (const [fdi, list] of Object.entries(treatmentsByFdi)) {
            counts[fdi] = list.length;
        }

        return counts;
    }, [treatmentsByFdi]);

    const selectedList = selectedTooth
        ? (treatmentsByFdi[selectedTooth] ?? [])
        : [];

    return (
        <div className="space-y-4 rounded-2xl border border-border/60 bg-card p-4 shadow-sm md:p-6">
            <RealisticOdontogram
                teeth={teeth}
                procedureCounts={procedureCounts}
                selectedTooth={selectedTooth}
                onSelectTooth={(fdi) =>
                    setSelectedTooth((cur) => (cur === fdi ? null : fdi))
                }
            />

            {selectedTooth && (
                <div className="rounded-xl border border-border/50 bg-muted/30 p-4">
                    <h4 className="mb-2 text-sm font-semibold">
                        {t('dental_chart.tooth_title', {
                            number: selectedTooth,
                        })}
                    </h4>

                    {selectedList.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            {t('treatment.no_tooth_procedures')}
                        </p>
                    ) : (
                        <ul className="space-y-1.5">
                            {selectedList.map((item, index) => (
                                <li
                                    key={index}
                                    className="flex items-center justify-between gap-3 text-sm"
                                >
                                    <span className="min-w-0 truncate">
                                        {item.service_name}
                                        {item.note ? (
                                            <span className="ms-2 text-xs text-muted-foreground">
                                                {item.note}
                                            </span>
                                        ) : null}
                                    </span>
                                    <span
                                        dir="ltr"
                                        className="shrink-0 font-medium tabular-nums"
                                    >
                                        {item.final_price.toLocaleString()}{' '}
                                        {t('common.currency')}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}

export default PlanRealisticChart;
