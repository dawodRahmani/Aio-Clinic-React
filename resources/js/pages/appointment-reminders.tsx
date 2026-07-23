import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlarmClock,
    CalendarDays,
    Clock,
    RefreshCw,
    UserCircle2,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { formatShamsiDate } from '@/lib/date';
import { cn } from '@/lib/utils';
import type { ReminderRow } from '@/modules/appointments/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    reminders: ReminderRow[];
    reminder_count: number;
}

export default function AppointmentReminders() {
    const { t } = useTranslation();
    const { reminders, reminder_count } = usePage<Props>().props;
    const [refreshing, setRefreshing] = useState(false);

    // Build the "time until" text from structured hours/minutes so it stays
    // translated (the backend `time_until` string is English-only).
    const timeUntil = (reminder: ReminderRow) => {
        const hours = reminder.hours_until;
        const minutes = reminder.minutes_until % 60;
        const minutesPart = `${minutes} ${t('appointment_reminders.minutes')}`;

        return hours >= 1
            ? `${hours} ${t('appointment_reminders.hours')} ${minutesPart}`
            : minutesPart;
    };

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        {
            title: t('appointment_reminders.title'),
            href: '/appointment-reminders',
        },
    ];

    function handleRefresh() {
        setRefreshing(true);
        router.reload({
            onFinish: () => setTimeout(() => setRefreshing(false), 400),
        });
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('appointment_reminders.title')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-md">
                            <AlarmClock className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">
                                {t('appointment_reminders.title')}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {t('appointment_reminders.subtitle')} (
                                {reminder_count})
                            </p>
                        </div>
                    </div>

                    <Button variant="outline" onClick={handleRefresh}>
                        <RefreshCw
                            className={cn(
                                'me-2 size-4',
                                refreshing && 'animate-spin',
                            )}
                        />
                        {t('appointment_reminders.refresh')}
                    </Button>
                </div>

                {/* List */}
                <div className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
                    {reminders.length > 0 ? (
                        <div className="divide-y divide-border/60">
                            {reminders.map((reminder) => (
                                <div
                                    key={reminder.id}
                                    className="flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between md:px-6"
                                >
                                    {/* Patient + dentist */}
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400">
                                            <UserCircle2 className="size-5" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold">
                                                {reminder.patient ? (
                                                    <Link
                                                        href={`/patients/${reminder.patient.id}`}
                                                        className="hover:underline"
                                                    >
                                                        {
                                                            reminder.patient
                                                                .full_name
                                                        }
                                                    </Link>
                                                ) : (
                                                    t(
                                                        'appointment_reminders.unknown_patient',
                                                    )
                                                )}
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {reminder.dentist?.name ??
                                                    t(
                                                        'appointment_reminders.no_doctor',
                                                    )}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Time-until + Shamsi date · time */}
                                    <div className="flex shrink-0 items-center gap-4 ps-13 sm:ps-0">
                                        <div className="text-end">
                                            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                <CalendarDays className="size-3.5" />
                                                <span>
                                                    {formatShamsiDate(
                                                        `${reminder.appointment_date}T00:00:00`,
                                                    )}
                                                    {' · '}
                                                    <span dir="ltr">
                                                        {reminder.appointment_time ??
                                                            '—'}
                                                    </span>
                                                </span>
                                            </p>
                                        </div>
                                        <span
                                            className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-orange-700 dark:bg-orange-900/40 dark:text-orange-300"
                                            title={t(
                                                'appointment_reminders.time_until',
                                            )}
                                        >
                                            <Clock className="size-3" />
                                            {timeUntil(reminder)}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted">
                                <AlarmClock className="size-6 text-muted-foreground" />
                            </div>
                            <h3 className="text-sm font-medium">
                                {t('appointment_reminders.no_upcoming')}
                            </h3>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {t('appointment_reminders.no_upcoming_desc')}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
