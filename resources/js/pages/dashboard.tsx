import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    Banknote,
    Bookmark,
    CalendarClock,
    CalendarDays,
    CalendarRange,
    Clock3,
    FlaskConical,
    UsersRound,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { formatShamsiDate } from '@/lib/date';
import { ExpenseDonut } from '@/modules/dashboard/components/expense-donut';
import { PatientsTrendChart } from '@/modules/dashboard/components/patients-trend-chart';
import { RecentAppointmentsCard } from '@/modules/dashboard/components/recent-appointments-card';
import { RecentPatientsCard } from '@/modules/dashboard/components/recent-patients-card';
import { StatCard } from '@/modules/dashboard/components/stat-card';
import type { StatCardProps } from '@/modules/dashboard/components/stat-card';
import {
    AppointmentStatusBadge,
    VisitStatusBadge,
} from '@/modules/dashboard/components/status-badges';
import type {
    DashboardStatsData,
    ExpenseChartData,
    PatientsTrendData,
    RecentAppointment,
    RecentPatient,
    RecentVisit,
    TodayAppointment,
} from '@/modules/dashboard/types';
import { dashboard } from '@/routes';
import type { BreadcrumbItem } from '@/types';

interface PageProps extends Record<string, unknown> {
    stats: DashboardStatsData;
    todaysAppointments: TodayAppointment[];
    recentVisits: RecentVisit[];
    expenseChartData: ExpenseChartData;
    patientsTrendData: PatientsTrendData;
    recentPatients: RecentPatient[];
    recentAppointments: RecentAppointment[];
    calendarType: 'shamsi' | 'AD';
    currentDate: string;
}

export default function Dashboard() {
    const { t } = useTranslation();
    const {
        stats,
        todaysAppointments,
        recentVisits,
        expenseChartData,
        patientsTrendData,
        recentPatients,
        recentAppointments,
        calendarType,
        currentDate,
    } = usePage<PageProps>().props;

    const formatMoney = (amount: number) =>
        `${Math.round(amount).toLocaleString()} ${t('common.currency')}`;

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: t('sidebar.dashboard'),
            href: dashboard(),
        },
    ];

    // ── DCMIS 8-card stat set ────────────────────────────────────────
    const statCards: StatCardProps[] = [
        {
            label: t('dashboard.appointmentsToday'),
            value: stats.appointmentsToday.toLocaleString(),
            icon: Clock3,
            iconBg: 'bg-emerald-100 dark:bg-emerald-900/40',
            iconColor: 'text-emerald-600 dark:text-emerald-400',
        },
        {
            label: t('dashboard.appointmentsThisWeek'),
            value: stats.appointmentsThisWeek.toLocaleString(),
            icon: CalendarClock,
            iconBg: 'bg-blue-100 dark:bg-blue-900/40',
            iconColor: 'text-blue-600 dark:text-blue-400',
        },
        {
            label: t('dashboard.patientsThisMonth'),
            value: stats.patientsThisMonth.toLocaleString(),
            sub: `${t('dashboard.totalPatients')}: ${stats.totalPatients.toLocaleString()}`,
            icon: UsersRound,
            iconBg: 'bg-purple-100 dark:bg-purple-900/40',
            iconColor: 'text-purple-600 dark:text-purple-400',
        },
        {
            label: t('dashboard.paymentsCollected'),
            value: formatMoney(stats.totalCollected),
            sub: `${t('dashboard.paymentsPending')}: ${formatMoney(stats.totalRemaining)}`,
            icon: Banknote,
            iconBg: 'bg-green-100 dark:bg-green-900/40',
            iconColor: 'text-green-600 dark:text-green-400',
            valueColor: 'text-green-700 dark:text-green-400',
        },
        {
            label: t('dashboard.activeAppointments'),
            value: stats.activeAppointments.toLocaleString(),
            icon: Bookmark,
            iconBg: 'bg-amber-100 dark:bg-amber-900/40',
            iconColor: 'text-amber-600 dark:text-amber-400',
        },
        {
            label: t('dashboard.appointmentsThisMonth'),
            value: stats.appointmentsThisMonth.toLocaleString(),
            icon: CalendarRange,
            iconBg: 'bg-teal-100 dark:bg-teal-900/40',
            iconColor: 'text-teal-600 dark:text-teal-400',
        },
        {
            label: t('dashboard.paidToLabs'),
            value: formatMoney(stats.labPaid),
            icon: FlaskConical,
            iconBg: 'bg-indigo-100 dark:bg-indigo-900/40',
            iconColor: 'text-indigo-600 dark:text-indigo-400',
        },
        {
            label: t('dashboard.pendingLabPayments'),
            value: formatMoney(stats.pendingLabPayments),
            icon: AlertTriangle,
            iconBg: 'bg-rose-100 dark:bg-rose-900/40',
            iconColor: 'text-rose-600 dark:text-rose-400',
            valueColor:
                stats.pendingLabPayments > 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : undefined,
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('dashboard.title')} />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                {/* ── Hero / welcome banner ──────────────────────── */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-emerald-600 via-emerald-700 to-teal-800 p-6 text-white shadow-lg">
                    <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-center">
                        <div>
                            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
                                {t('dashboard.welcome')}
                            </h2>
                            <p className="mt-1 text-sm text-white/80 md:text-base">
                                {t('dashboard.overview')} · {currentDate}
                            </p>
                        </div>
                        <div className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 backdrop-blur-sm">
                            <CalendarDays className="size-5" />
                            <span className="text-sm font-medium">
                                {calendarType === 'shamsi'
                                    ? t('settings.shamsi')
                                    : t('settings.gregorian')}
                            </span>
                        </div>
                    </div>
                </div>

                {/* ── Stat cards (DCMIS 8-card set) ──────────────── */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {statCards.map((card) => (
                        <StatCard key={card.label} {...card} />
                    ))}
                </div>

                {/* ── Analytics: charts + recent activity ────────── */}
                <div className="grid gap-4 xl:grid-cols-3">
                    <div className="grid gap-4 lg:grid-cols-2 xl:col-span-2">
                        <ExpenseDonut data={expenseChartData} />
                        <PatientsTrendChart data={patientsTrendData} />
                    </div>

                    <div className="space-y-4">
                        <RecentPatientsCard patients={recentPatients ?? []} />
                        <RecentAppointmentsCard
                            appointments={recentAppointments ?? []}
                        />
                    </div>
                </div>

                {/* ── Today's appointments + Recent visits ──────── */}
                <div className="grid gap-4 md:grid-cols-2">
                    {/* Today's appointments */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-3">
                            <CardTitle className="text-base font-semibold">
                                {t('dashboard.todaysAppointments')}
                            </CardTitle>
                            <Link
                                href="/appointments"
                                className="text-sm text-primary hover:underline"
                            >
                                {t('dashboard.viewAll')}
                            </Link>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            {todaysAppointments.length === 0 ? (
                                <p className="py-8 text-center text-sm text-muted-foreground">
                                    {t('dashboard.noAppointments')}
                                </p>
                            ) : (
                                todaysAppointments.map((appointment) => (
                                    <div
                                        key={appointment.id}
                                        className="flex items-center justify-between gap-3 rounded-lg border p-3"
                                    >
                                        <div className="min-w-0 space-y-0.5">
                                            <p className="truncate text-sm font-medium">
                                                {appointment.patient_name}
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {appointment.doctor_name ?? '—'}
                                                {appointment.reason
                                                    ? ` · ${appointment.reason}`
                                                    : ''}
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-2">
                                            {appointment.time && (
                                                <span
                                                    className="text-xs font-medium text-muted-foreground"
                                                    dir="ltr"
                                                >
                                                    {appointment.time}
                                                </span>
                                            )}
                                            <AppointmentStatusBadge
                                                status={appointment.status}
                                            />
                                        </div>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>

                    {/* Recent visits */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-3">
                            <CardTitle className="text-base font-semibold">
                                {t('dashboard.recentVisits')}
                            </CardTitle>
                            <Link
                                href="/visits"
                                className="text-sm text-primary hover:underline"
                            >
                                {t('dashboard.viewAll')}
                            </Link>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            {recentVisits.length === 0 ? (
                                <p className="py-8 text-center text-sm text-muted-foreground">
                                    {t('dashboard.noVisits')}
                                </p>
                            ) : (
                                recentVisits.map((visit) => (
                                    <div
                                        key={visit.id}
                                        className="flex items-center justify-between gap-3 rounded-lg border p-3"
                                    >
                                        <div className="min-w-0 space-y-0.5">
                                            <p className="truncate text-sm font-medium">
                                                {visit.patient_name}
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {formatShamsiDate(
                                                    visit.visit_date,
                                                )}
                                                {visit.doctor_name
                                                    ? ` · ${visit.doctor_name}`
                                                    : ''}
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-2">
                                            <span className="text-sm font-medium">
                                                {formatMoney(visit.fee)}
                                            </span>
                                            <VisitStatusBadge
                                                status={visit.status}
                                            />
                                        </div>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Footer */}
                <footer className="mt-auto space-y-0.5 border-t pt-4 pb-2 text-center">
                    <p className="text-xs text-muted-foreground/60">
                        Developed by{' '}
                        <span className="font-medium">Hadaf e Bartar ICT</span>
                    </p>
                    <p className="text-[11px] text-muted-foreground/40">
                        Kota-e-Sangi, 1st Street (Babrak Street), House 32
                        &middot; 0789409014 | 070 880 5207
                    </p>
                </footer>
            </div>
        </AppLayout>
    );
}
