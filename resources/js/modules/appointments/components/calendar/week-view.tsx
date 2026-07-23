import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { AppointmentRow } from '../../types';
import { AppointmentSlotCard } from './appointment-slot-card';
import {
    groupByDayAndSlot,
    shamsiDayOfMonth,
    TIME_SLOTS,
    todayIso,
    weekDays,
    weekdayName,
} from './calendar-utils';

interface WeekViewProps {
    range: { start: string; end: string };
    appointments: AppointmentRow[];
    canCreate: boolean;
    onSlotClick: (date: string, time: string) => void;
}

/** Saturday-start 7-column week grid with 30-minute time rows. */
export function WeekView({
    range,
    appointments,
    canCreate,
    onSlotClick,
}: WeekViewProps) {
    const { t, i18n } = useTranslation();
    const days = weekDays(range.start);
    const byDay = groupByDayAndSlot(appointments);
    const today = todayIso();

    return (
        <div className="overflow-x-auto">
            <div className="max-h-[70vh] overflow-y-auto">
                <table
                    className="w-full border-collapse"
                    style={{ minWidth: '56rem' }}
                >
                    {/* Day headers */}
                    <thead className="sticky top-0 z-10 bg-card shadow-sm">
                        <tr>
                            <th className="w-16 border-b border-border px-3 py-2 text-end text-xs font-medium text-muted-foreground">
                                {t('appointment_calendar.time')}
                            </th>
                            {days.map((day) => {
                                const isToday = day === today;

                                return (
                                    <th
                                        key={day}
                                        className={cn(
                                            'border-s border-b border-border px-2 py-2 text-center text-xs font-semibold',
                                            isToday
                                                ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/10 dark:text-blue-400'
                                                : 'text-foreground/70',
                                        )}
                                    >
                                        <div>
                                            {weekdayName(day, i18n.language)}
                                        </div>
                                        <div
                                            className={cn(
                                                'text-base',
                                                isToday
                                                    ? 'font-bold'
                                                    : 'font-medium',
                                            )}
                                        >
                                            {shamsiDayOfMonth(day)}
                                        </div>
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>

                    <tbody>
                        {TIME_SLOTS.map((slot) => {
                            const isHour = slot.endsWith(':00');

                            return (
                                <tr
                                    key={slot}
                                    className={cn(
                                        'border-b border-border/40',
                                        !isHour && 'bg-muted/20',
                                    )}
                                >
                                    <td className="w-16 px-3 py-1.5 text-end align-top">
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

                                    {days.map((day) => {
                                        const cellAppointments =
                                            byDay[day]?.[slot] ?? [];
                                        const isToday = day === today;

                                        return (
                                            <td
                                                key={day}
                                                className={cn(
                                                    'min-w-[7rem] border-s border-border/40 px-1 py-1 align-top',
                                                    isToday &&
                                                        'bg-blue-50/30 dark:bg-blue-900/5',
                                                    canCreate &&
                                                        'group/wcell cursor-pointer',
                                                )}
                                                onClick={
                                                    canCreate
                                                        ? () =>
                                                              onSlotClick(
                                                                  day,
                                                                  slot,
                                                              )
                                                        : undefined
                                                }
                                            >
                                                {cellAppointments.length > 0 ? (
                                                    <div
                                                        className="flex flex-col gap-0.5"
                                                        onClick={(e) =>
                                                            e.stopPropagation()
                                                        }
                                                    >
                                                        {cellAppointments.map(
                                                            (apt) => (
                                                                <AppointmentSlotCard
                                                                    key={apt.id}
                                                                    appointment={
                                                                        apt
                                                                    }
                                                                    variant="week"
                                                                />
                                                            ),
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="flex h-7 items-center justify-center">
                                                        {canCreate && (
                                                            <span className="text-[9px] text-muted-foreground/50 opacity-0 transition-opacity select-none group-hover/wcell:opacity-100">
                                                                +
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
