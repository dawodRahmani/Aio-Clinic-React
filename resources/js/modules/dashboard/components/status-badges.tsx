import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { AppointmentStatus, VisitStatus } from '../types';

const APPOINTMENT_STYLES: Record<AppointmentStatus, string> = {
    scheduled: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-400',
    completed:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
    cancelled: 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400',
    no_show:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
};

export function AppointmentStatusBadge({
    status,
}: {
    status: AppointmentStatus;
}) {
    const { t } = useTranslation();

    const labels: Record<AppointmentStatus, string> = {
        scheduled: t('appointments.statusScheduled'),
        completed: t('appointments.statusCompleted'),
        cancelled: t('appointments.statusCancelled'),
        no_show: t('appointments.statusNoShow'),
    };

    return (
        <Badge
            variant="secondary"
            className={cn(
                'font-normal',
                APPOINTMENT_STYLES[status] ?? 'bg-muted text-muted-foreground',
            )}
        >
            {labels[status] ?? status}
        </Badge>
    );
}

export function VisitStatusBadge({ status }: { status: VisitStatus }) {
    const { t } = useTranslation();

    return (
        <Badge
            variant="secondary"
            className={cn(
                'font-normal',
                status === 'paid'
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
                    : 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400',
            )}
        >
            {status === 'paid'
                ? t('visits.statusPaid')
                : t('visits.statusUnpaid')}
        </Badge>
    );
}
