import { Link } from '@inertiajs/react';
import { CalendarDays } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { RecentAppointment } from '../types';
import { AppointmentStatusBadge } from './status-badges';

interface Props {
    appointments: RecentAppointment[];
}

/** Recent-appointments activity card with status badges (DCMIS parity). */
export function RecentAppointmentsCard({ appointments }: Props) {
    const { t } = useTranslation();

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-base font-semibold">
                    {t('dashboard.recentAppointments')}
                </CardTitle>
                <Link
                    href="/appointments"
                    className="text-sm text-primary hover:underline"
                >
                    {t('dashboard.viewAll')}
                </Link>
            </CardHeader>
            <CardContent className="space-y-2">
                {appointments.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
                        <CalendarDays className="size-6 opacity-50" />
                        <p className="text-sm">
                            {t('dashboard.noRecentAppointments')}
                        </p>
                    </div>
                ) : (
                    appointments.map((appointment) => (
                        <div
                            key={appointment.id}
                            className="flex items-center gap-3 rounded-md px-2 py-1.5"
                        >
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                    <p className="truncate text-sm font-medium">
                                        {appointment.patient_name}
                                    </p>
                                    <AppointmentStatusBadge
                                        status={appointment.status}
                                    />
                                </div>
                                <p className="truncate text-xs text-muted-foreground">
                                    {appointment.formatted_date ?? '—'}
                                    {appointment.time && (
                                        <span dir="ltr">
                                            {' '}
                                            · {appointment.time}
                                        </span>
                                    )}
                                </p>
                            </div>
                        </div>
                    ))
                )}
            </CardContent>
        </Card>
    );
}
