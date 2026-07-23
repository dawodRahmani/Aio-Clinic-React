import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import type { PlanStatus } from '../../types';

const STATUS_BADGES: Record<PlanStatus, string> = {
    pending:
        'border-yellow-200 bg-yellow-100 text-yellow-800 dark:border-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
    in_progress:
        'border-blue-200 bg-blue-100 text-blue-800 dark:border-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    completed:
        'border-green-200 bg-green-100 text-green-800 dark:border-green-700 dark:bg-green-900/30 dark:text-green-300',
    cancelled:
        'border-red-200 bg-red-100 text-red-800 dark:border-red-700 dark:bg-red-900/30 dark:text-red-300',
};

interface PlanStatusBadgeProps {
    status: PlanStatus;
}

/** Colored badge for a treatment-plan status (label via `treatment.status_*`). */
export function PlanStatusBadge({ status }: PlanStatusBadgeProps) {
    const { t } = useTranslation();

    return (
        <Badge
            variant="outline"
            className={`text-xs font-semibold ${STATUS_BADGES[status] ?? STATUS_BADGES.pending}`}
        >
            {t(`treatment.status_${status}`)}
        </Badge>
    );
}

export default PlanStatusBadge;
