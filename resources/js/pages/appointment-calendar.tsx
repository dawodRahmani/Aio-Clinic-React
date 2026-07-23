import { Head, router, usePage } from '@inertiajs/react';
import { CalendarDays } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import { BookingDialog } from '@/modules/appointments/components/calendar/booking-dialog';
import { CalendarToolbar } from '@/modules/appointments/components/calendar/calendar-toolbar';
import { DayView } from '@/modules/appointments/components/calendar/day-view';
import { WeekView } from '@/modules/appointments/components/calendar/week-view';
import type {
    AppointmentRow,
    DoctorOption,
} from '@/modules/appointments/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    appointments: AppointmentRow[];
    doctors: DoctorOption[];
    view: 'day' | 'week';
    date: string;
    range: { start: string; end: string };
}

export default function AppointmentCalendar() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { appointments, doctors, view, date, range } = usePage<Props>().props;

    const canCreate = can('appointment.create');

    const [booking, setBooking] = useState<{
        open: boolean;
        date: string;
        time: string;
    }>({ open: false, date, time: '' });

    // Auto-refresh appointments every 30s (parity with DCMIS wire:poll.30s)
    useEffect(() => {
        const timer = setInterval(() => {
            router.reload({ only: ['appointments'] });
        }, 30_000);

        return () => clearInterval(timer);
    }, []);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        {
            title: t('appointment_calendar.title'),
            href: '/appointments/calendar',
        },
    ];

    const openBookingSlot = (slotDate: string, slotTime: string) =>
        setBooking({ open: true, date: slotDate, time: slotTime });

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('appointment_calendar.title')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Page header */}
                <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md">
                        <CalendarDays className="size-5" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold">
                            {t('appointment_calendar.title')}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {t('appointment_calendar.subtitle')}
                        </p>
                    </div>
                </div>

                {/* Calendar card */}
                <div className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
                    <CalendarToolbar
                        view={view}
                        date={date}
                        range={range}
                        canCreate={canCreate}
                        onBook={() => openBookingSlot(date, '')}
                    />

                    {view === 'day' ? (
                        <DayView
                            date={date}
                            appointments={appointments}
                            canCreate={canCreate}
                            onSlotClick={openBookingSlot}
                        />
                    ) : (
                        <WeekView
                            range={range}
                            appointments={appointments}
                            canCreate={canCreate}
                            onSlotClick={openBookingSlot}
                        />
                    )}

                    {/* Auto-refresh footer */}
                    <div className="flex items-center gap-1.5 border-t border-border/60 bg-muted/30 px-4 py-2">
                        <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-emerald-500" />
                        <span className="text-[10px] text-muted-foreground">
                            {t('appointment_calendar.auto_refresh')}
                        </span>
                    </div>
                </div>
            </div>

            <BookingDialog
                open={booking.open}
                onClose={() => setBooking((b) => ({ ...b, open: false }))}
                doctors={doctors}
                initialDate={booking.date}
                initialTime={booking.time}
            />
        </AppLayout>
    );
}
