import { useTranslation } from 'react-i18next';
import { formatShamsiDate } from '@/lib/date';
import type { PlanSummary } from '../../types';
import { PlanStatusBadge } from './plan-status-badge';

interface PlanInfoCardProps {
    plan: PlanSummary;
}

/**
 * Plan header card of the read-only chart viewer: id, status badge, doctor,
 * Shamsi date range and description.
 */
export function PlanInfoCard({ plan }: PlanInfoCardProps) {
    const { t } = useTranslation();

    return (
        <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                    <h3 className="text-sm font-medium text-muted-foreground">
                        {t('treatment.plan_id')}
                    </h3>
                    <p className="mt-1 text-lg font-semibold">#{plan.id}</p>
                </div>
                <div>
                    <h3 className="text-sm font-medium text-muted-foreground">
                        {t('treatment.status')}
                    </h3>
                    <div className="mt-1.5">
                        <PlanStatusBadge status={plan.status} />
                    </div>
                </div>
                <div>
                    <h3 className="text-sm font-medium text-muted-foreground">
                        {t('treatment.doctor')}
                    </h3>
                    <p className="mt-1 text-sm">
                        {plan.doctor?.name ?? (
                            <span className="text-muted-foreground">
                                {t('treatment.not_assigned')}
                            </span>
                        )}
                    </p>
                </div>
                <div>
                    <h3 className="text-sm font-medium text-muted-foreground">
                        {t('treatment.date_range')}
                    </h3>
                    <p className="mt-1 text-sm" dir="ltr">
                        {formatShamsiDate(plan.start_date)} —{' '}
                        {formatShamsiDate(plan.end_date)}
                    </p>
                </div>
            </div>

            {plan.description && (
                <div className="mt-4">
                    <h3 className="text-sm font-medium text-muted-foreground">
                        {t('treatment.description')}
                    </h3>
                    <p className="mt-1 text-sm whitespace-pre-wrap">
                        {plan.description}
                    </p>
                </div>
            )}
        </div>
    );
}

export default PlanInfoCard;
