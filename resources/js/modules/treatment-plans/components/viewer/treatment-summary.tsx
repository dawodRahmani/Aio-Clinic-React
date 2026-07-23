import { useTranslation } from 'react-i18next';
import type { Quadrant, TeethTreatment, TeethTreatments } from '../../types';

/** Display order + label key per quadrant (matches the chart layout). */
const QUADRANT_LABELS: Array<{ quadrant: Quadrant; labelKey: string }> = [
    { quadrant: 'Q1', labelKey: 'treatment.upper_right' },
    { quadrant: 'Q2', labelKey: 'treatment.upper_left' },
    { quadrant: 'Q4', labelKey: 'treatment.lower_right' },
    { quadrant: 'Q3', labelKey: 'treatment.lower_left' },
];

interface TreatmentSummaryProps {
    teethTreatments: TeethTreatments;
    externalServices: TeethTreatment[];
}

/**
 * Per-quadrant list of "Tooth N: service…" entries below the odontogram,
 * plus the plan's general (non-tooth) services.
 */
export function TreatmentSummary({
    teethTreatments,
    externalServices,
}: TreatmentSummaryProps) {
    const { t } = useTranslation();

    const quadrantsWithData = QUADRANT_LABELS.filter(
        ({ quadrant }) =>
            Object.keys(teethTreatments[quadrant] ?? {}).length > 0,
    );

    if (quadrantsWithData.length === 0 && externalServices.length === 0) {
        return null;
    }

    return (
        <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
            <h2 className="mb-6 text-xl font-bold">
                {t('treatment.treatment_summary')}
            </h2>

            {quadrantsWithData.length > 0 && (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {quadrantsWithData.map(({ quadrant, labelKey }) => {
                        const teeth = teethTreatments[quadrant] ?? {};
                        const toothNumbers = Object.keys(teeth).sort(
                            (a, b) => Number(a) - Number(b),
                        );

                        return (
                            <div
                                key={quadrant}
                                className="rounded-xl border border-border/60 p-4"
                            >
                                <h3 className="mb-3 font-medium">
                                    {t(labelKey)} ({quadrant})
                                </h3>
                                <div className="space-y-2">
                                    {toothNumbers.map((tooth) => (
                                        <div key={tooth} className="text-sm">
                                            <div className="font-medium">
                                                {t('treatment.tooth_number', {
                                                    number: tooth,
                                                })}
                                                :
                                            </div>
                                            {teeth[tooth].map(
                                                (treatment, index) => (
                                                    <div
                                                        key={index}
                                                        className="ms-2 text-muted-foreground"
                                                    >
                                                        •{' '}
                                                        {treatment.service_name}
                                                    </div>
                                                ),
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {externalServices.length > 0 && (
                <div
                    className={
                        quadrantsWithData.length > 0
                            ? 'mt-8 border-t border-border/60 pt-6'
                            : ''
                    }
                >
                    <h3 className="mb-4 font-medium">
                        {t('treatment.external_services')}
                    </h3>
                    <div className="space-y-3">
                        {externalServices.map((service, index) => (
                            <div
                                key={index}
                                className="rounded-xl border border-border/60 p-3"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-medium">
                                        {service.service_name}
                                    </span>
                                    <span className="text-sm text-muted-foreground">
                                        {service.final_price.toLocaleString()}{' '}
                                        {t('common.currency')}
                                    </span>
                                </div>
                                {service.note && (
                                    <div className="mt-1 text-sm text-muted-foreground">
                                        {service.note}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export default TreatmentSummary;
