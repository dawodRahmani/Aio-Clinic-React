import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { AppointmentRow } from '../../types';
import { AppointmentSlotCard } from './appointment-slot-card';
import { groupBySlot, TIME_SLOTS } from './calendar-utils';

interface DayViewProps {
    date: string;
    appointments: AppointmentRow[];
    canCreate: boolean;
    onSlotClick: (date: string, time: string) => void;
}

/** 08:00–19:00 time grid for a single day with 30-minute rows. */
export function DayView({
    date,
    appointments,
    canCreate,
    onSlotClick,
}: DayViewProps) {
    const { t } = useTranslation();
    const bySlot = groupBySlot(
        appointments.filter((a) => a.appointment_date === date),
    );

    return (
        <div className="max-h-[70vh] overflow-y-auto">
            <table className="w-full border-collapse">
                <tbody>
                    {TIME_SLOTS.map((slot) => {
                        const slotAppointments = bySlot[slot] ?? [];
                        const isHour = slot.endsWith(':00');

                        return (
                            <tr
                                key={slot}
                                className={cn(
                                    'border-b border-border/40',
                                    !isHour && 'bg-muted/20',
                                )}
                            >
                                {/* Time label */}
                                <td className="w-16 shrink-0 px-3 py-2 align-top">
                                    <span
                                        dir="ltr"
                                        className={cn(
                                            'text-xs',
                                            isHour
                                                ? 'font-semibold text-foreground/80'
                                                : 'text-muted-foreground/40',
                                        )}
                                    >
                                        {isHour ? slot : ''}
                                    </span>
                                </td>

                                {/* Divider */}
                                <td className="w-3 p-0 align-top">
                                    <div
                                        className={cn(
                                            'h-full border-e',
                                            isHour
                                                ? 'border-border'
                                                : 'border-dashed border-border/50',
                                        )}
                                    />
                                </td>

                                {/* Cards / clickable empty area */}
                                <td
                                    className={cn(
                                        'px-2 py-1 align-top',
                                        canCreate &&
                                            'group/slot cursor-pointer',
                                    )}
                                    onClick={
                                        canCreate
                                            ? () => onSlotClick(date, slot)
                                            : undefined
                                    }
                                >
                                    {slotAppointments.length > 0 ? (
                                        <div
                                            className="flex flex-wrap gap-2"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            {slotAppointments.map((apt) => (
                                                <AppointmentSlotCard
                                                    key={apt.id}
                                                    appointment={apt}
                                                    variant="day"
                                                />
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="flex h-8 items-center">
                                            {canCreate && (
                                                <span className="text-[10px] text-muted-foreground/50 opacity-0 transition-opacity select-none group-hover/slot:opacity-100">
                                                    {t(
                                                        'appointment_calendar.add_hint',
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
