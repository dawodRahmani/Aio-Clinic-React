import { Clock, DoorOpen, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { AppointmentRow } from '../../types';
import { statusMeta } from './calendar-utils';

interface AppointmentSlotCardProps {
    appointment: AppointmentRow;
    /** "day" = roomy card, "week" = compact card */
    variant: 'day' | 'week';
}

/** Status-colored appointment card rendered inside a calendar slot. */
export function AppointmentSlotCard({
    appointment,
    variant,
}: AppointmentSlotCardProps) {
    const { t } = useTranslation();
    const meta = statusMeta(appointment);
    const patientName =
        appointment.patient?.full_name ??
        t('appointment_calendar.unknown_patient');

    if (variant === 'week') {
        return (
            <div
                className={cn(
                    'rounded border p-1 text-[10px] leading-tight',
                    meta.card,
                )}
            >
                <div className="truncate font-semibold text-foreground">
                    {patientName}
                </div>
                <div className="mt-0.5 flex items-center justify-between gap-1 text-muted-foreground">
                    <span dir="ltr">{appointment.appointment_time ?? '—'}</span>
                    <span
                        className={cn(
                            'rounded-full px-1 py-px font-medium',
                            meta.badge,
                        )}
                    >
                        {t(meta.labelKey)}
                    </span>
                </div>
                {appointment.dentist && (
                    <div className="mt-0.5 truncate text-muted-foreground">
                        {appointment.dentist.name}
                    </div>
                )}
            </div>
        );
    }

    return (
        <div
            className={cn(
                'max-w-xs min-w-[160px] flex-1 rounded-lg border p-2.5 transition-shadow hover:shadow-sm',
                meta.card,
            )}
        >
            <div className="mb-1 flex items-start justify-between gap-1">
                <span className="truncate text-xs leading-tight font-semibold text-foreground">
                    {patientName}
                </span>
                <span
                    className={cn(
                        'shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium',
                        meta.badge,
                    )}
                >
                    {t(meta.labelKey)}
                </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="size-3 shrink-0" />
                <span dir="ltr">{appointment.appointment_time ?? '—'}</span>
                {appointment.duration_minutes ? (
                    <span className="text-[10px]">
                        ({appointment.duration_minutes}m)
                    </span>
                ) : null}
            </div>
            {appointment.dentist && (
                <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                    <User className="size-3 shrink-0" />
                    <span className="truncate">{appointment.dentist.name}</span>
                </div>
            )}
            {appointment.room && (
                <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground/80">
                    <DoorOpen className="size-3 shrink-0" />
                    {t('appointment_calendar.room')}: {appointment.room}
                </div>
            )}
        </div>
    );
}
