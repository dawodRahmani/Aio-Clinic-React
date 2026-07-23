import { router } from '@inertiajs/react';
import { Clock, UserCircle2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { formatTime } from '@/lib/date';
import { cn } from '@/lib/utils';
import type { AppointmentRow, CheckInStatus } from '../../types';

export type WaitingColumnKey =
    | 'expected'
    | 'arrived'
    | 'in_chair'
    | 'completed';

interface WaitingRoomCardProps {
    appointment: AppointmentRow;
    column: WaitingColumnKey;
    canEdit: boolean;
}

/** Minutes elapsed since an ISO timestamp, formatted "1h 05m" / "12m". */
function waitedLabel(since: string | null): string | null {
    if (!since) {
        return null;
    }

    const ms = Date.now() - new Date(since).getTime();

    if (Number.isNaN(ms) || ms < 0) {
        return null;
    }

    const total = Math.floor(ms / 60000);
    const hours = Math.floor(total / 60);
    const minutes = total % 60;

    return hours > 0
        ? `${hours}h ${String(minutes).padStart(2, '0')}m`
        : `${minutes}m`;
}

const COLUMN_BADGE: Record<
    WaitingColumnKey,
    { labelKey: string; badge: string }
> = {
    expected: {
        labelKey: 'waiting_room.scheduled',
        badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    },
    arrived: {
        labelKey: 'waiting_room.waiting',
        badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    },
    in_chair: {
        labelKey: 'waiting_room.in_chair',
        badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    },
    completed: {
        labelKey: 'waiting_room.done',
        badge: 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400',
    },
};

export function WaitingRoomCard({
    appointment,
    column,
    canEdit,
}: WaitingRoomCardProps) {
    const { t } = useTranslation();
    const [updating, setUpdating] = useState(false);
    const meta = COLUMN_BADGE[column];
    const waited = waitedLabel(appointment.arrived_at);

    function setStatus(status: CheckInStatus) {
        setUpdating(true);
        router.patch(
            `/waiting-room/${appointment.id}/status`,
            { check_in_status: status },
            {
                preserveScroll: true,
                onFinish: () => setUpdating(false),
            },
        );
    }

    const isCompleted = column === 'completed';

    return (
        <div
            className={cn(
                'space-y-3 rounded-xl border border-border/60 bg-card p-4 shadow-sm',
                column === 'arrived' &&
                    'border-amber-200 dark:border-amber-700/50',
                column === 'in_chair' &&
                    'border-emerald-200 dark:border-emerald-700/50',
                isCompleted && 'space-y-2 opacity-75',
            )}
        >
            {/* Patient + time + badge */}
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <p
                        className={cn(
                            'truncate text-sm font-semibold',
                            isCompleted &&
                                'font-medium text-muted-foreground line-through decoration-muted-foreground/60',
                        )}
                    >
                        {appointment.patient?.full_name ?? '—'}
                    </p>
                    <p
                        className="mt-0.5 text-xs text-muted-foreground"
                        dir="ltr"
                    >
                        {appointment.appointment_time ?? '—'}
                    </p>
                </div>
                <span
                    className={cn(
                        'inline-flex shrink-0 items-center rounded-full px-1.5 py-0.5 text-xs font-medium',
                        meta.badge,
                    )}
                >
                    {t(meta.labelKey)}
                </span>
            </div>

            {/* Dentist + timing details */}
            <div className="space-y-1 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5 truncate">
                    <UserCircle2 className="size-3.5 shrink-0" />
                    <span className="truncate">
                        {appointment.dentist?.name ??
                            t('waiting_room.no_doctor_yet')}
                    </span>
                </div>
                {column === 'arrived' && appointment.arrived_at && (
                    <div className="flex items-center gap-1.5">
                        <Clock className="size-3.5 shrink-0" />
                        <span>
                            {t('waiting_room.arrived_at')}{' '}
                            <span dir="ltr">
                                {formatTime(appointment.arrived_at)}
                            </span>
                            {waited && (
                                <span className="ms-1 font-medium text-amber-600 dark:text-amber-400">
                                    ({t('waiting_room.waited')} {waited})
                                </span>
                            )}
                        </span>
                    </div>
                )}
                {column === 'in_chair' && appointment.in_chair_at && (
                    <div className="flex items-center gap-1.5">
                        <Clock className="size-3.5 shrink-0" />
                        <span>
                            {t('waiting_room.seated_at')}{' '}
                            <span dir="ltr">
                                {formatTime(appointment.in_chair_at)}
                            </span>
                        </span>
                    </div>
                )}
            </div>

            {/* Advance + absent actions. "Absent" (no-show) is available at
                every active stage — a patient can leave after any wait. */}
            {canEdit && !isCompleted && (
                <div className="flex gap-2">
                    {column === 'expected' && (
                        <Button
                            size="sm"
                            disabled={updating}
                            onClick={() => setStatus('arrived')}
                            className="h-8 flex-1 bg-emerald-600 text-xs text-white hover:bg-emerald-700"
                        >
                            {t('waiting_room.mark_arrived')}
                        </Button>
                    )}
                    {column === 'arrived' && (
                        <Button
                            size="sm"
                            disabled={updating}
                            onClick={() => setStatus('in_chair')}
                            className="h-8 flex-1 bg-blue-600 text-xs text-white hover:bg-blue-700"
                        >
                            {t('waiting_room.call_in')}
                        </Button>
                    )}
                    {column === 'in_chair' && (
                        <Button
                            size="sm"
                            disabled={updating}
                            onClick={() => setStatus('done')}
                            className="h-8 flex-1 bg-slate-500 text-xs text-white hover:bg-slate-600"
                        >
                            {t('waiting_room.mark_done')}
                        </Button>
                    )}
                    <Button
                        size="sm"
                        variant="outline"
                        disabled={updating}
                        onClick={() => setStatus('no_show')}
                        className="h-8 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-900/20"
                    >
                        {t('waiting_room.no_show')}
                    </Button>
                </div>
            )}
        </div>
    );
}
