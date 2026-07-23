import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import type { LabOrderStatus } from '../types';

const STATUS_STYLES: Record<LabOrderStatus, string> = {
    pending:
        'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700',
    sent_for_confirmation:
        'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-700',
    in_progress:
        'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-700',
    completed:
        'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-700',
    delivered:
        'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-700',
    cancelled:
        'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700',
};

export function OrderStatusBadge({ status }: { status: LabOrderStatus }) {
    const { t } = useTranslation();

    return (
        <Badge
            variant="outline"
            className={`text-xs font-medium ${STATUS_STYLES[status] ?? ''}`}
        >
            {t(`lab.statuses.${status}`)}
        </Badge>
    );
}
