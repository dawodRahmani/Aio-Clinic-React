import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import type { AppointmentStatus } from '../types';

const STATUS_STYLES: Record<AppointmentStatus, string> = {
    scheduled:
        'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-700',
    completed:
        'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-600',
    cancelled:
        'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700',
};

const STATUS_LABEL_KEYS: Record<AppointmentStatus, string> = {
    scheduled: 'appointments.statusScheduled',
    completed: 'appointments.statusCompleted',
    cancelled: 'appointments.statusCancelled',
};

interface AppointmentStatusBadgeProps {
    status: AppointmentStatus;
    className?: string;
}

export function AppointmentStatusBadge({
    status,
    className,
}: AppointmentStatusBadgeProps) {
    const { t } = useTranslation();

    return (
        <Badge
            variant="outline"
            className={`text-xs font-medium ${STATUS_STYLES[status]} ${className ?? ''}`}
        >
            {t(STATUS_LABEL_KEYS[status])}
        </Badge>
    );
}
