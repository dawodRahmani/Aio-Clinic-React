import { Loader2, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatShamsiDate } from '@/lib/date';
import type { PatientContext } from '../types';
import { AppointmentStatusBadge } from './appointment-status-badge';

interface PatientContextPanelProps {
    patientId: number | null;
}

/**
 * Patient Context Panel — fetches GET /appointments/{patientId}/context and
 * shows blood type, last appointment, outstanding balance, active plans and
 * medical alerts for the selected patient.
 */
export function PatientContextPanel({ patientId }: PatientContextPanelProps) {
    const { t } = useTranslation();

    // Result keyed by the patient it was fetched for — anything fetched for a
    // different patient is treated as stale (i.e. still loading).
    const [result, setResult] = useState<{
        patientId: number;
        context: PatientContext | null;
        failed: boolean;
    } | null>(null);

    useEffect(() => {
        if (!patientId) {
            return;
        }

        const controller = new AbortController();

        fetch(`/appointments/${patientId}/context`, {
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
            credentials: 'same-origin',
            signal: controller.signal,
        })
            .then((res) => {
                if (!res.ok) {
                    throw new Error('Failed to load patient context');
                }

                return res.json();
            })
            .then((data: PatientContext) =>
                setResult({ patientId, context: data, failed: false }),
            )
            .catch(() => {
                if (!controller.signal.aborted) {
                    setResult({ patientId, context: null, failed: true });
                }
            });

        return () => controller.abort();
    }, [patientId]);

    const isStale = result?.patientId !== patientId;
    const loading = !!patientId && isStale;
    const context = isStale ? null : (result?.context ?? null);
    const failed = !isStale && !!result?.failed;

    // Empty state — no patient selected yet.
    if (!patientId) {
        return (
            <div className="rounded-lg border border-dashed border-border bg-muted/30 p-4 text-center">
                <UserRound className="mx-auto mb-2 size-8 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">
                    {t('appointments.selectPatientHint')}
                </p>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center gap-2 rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                {t('common.loading')}
            </div>
        );
    }

    if (failed || !context) {
        return (
            <div className="rounded-lg border border-dashed border-border bg-muted/30 p-4 text-center">
                <p className="text-sm text-muted-foreground">
                    {t('appointments.contextLoadFailed')}
                </p>
            </div>
        );
    }

    const negativeBloodType = context.blood_type?.endsWith('-') ?? false;

    return (
        <div className="overflow-hidden rounded-lg border border-border bg-card text-sm shadow-sm">
            {/* Header: name + code */}
            <div className="flex items-center justify-between gap-2 bg-muted/50 px-3 py-2.5">
                <div className="min-w-0">
                    <p className="truncate font-semibold">
                        {context.full_name}
                    </p>
                    {context.surname && (
                        <p className="truncate text-xs text-muted-foreground">
                            {context.surname}
                        </p>
                    )}
                </div>
                <span
                    className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground"
                    dir="ltr"
                >
                    {context.patient_code ?? '—'}
                </span>
            </div>

            <div className="divide-y divide-border/60">
                {/* Blood type */}
                {context.blood_type && (
                    <div className="flex items-center justify-between gap-2 px-3 py-2">
                        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                            {t('appointments.bloodType')}
                        </span>
                        <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold ring-1 ring-inset ${
                                negativeBloodType
                                    ? 'bg-red-50 text-red-700 ring-red-200 dark:bg-red-900/30 dark:text-red-300 dark:ring-red-800'
                                    : 'bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:ring-blue-800'
                            }`}
                            dir="ltr"
                        >
                            {context.blood_type}
                        </span>
                    </div>
                )}

                {/* Last appointment */}
                <div className="px-3 py-2">
                    <p className="mb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        {t('appointments.lastAppointment')}
                    </p>
                    {context.last_appointment ? (
                        <div className="flex items-center justify-between gap-2">
                            <span>
                                {formatShamsiDate(
                                    context.last_appointment.date,
                                )}
                            </span>
                            <AppointmentStatusBadge
                                status={context.last_appointment.status}
                            />
                        </div>
                    ) : (
                        <p className="text-muted-foreground italic">
                            {t('appointments.noAppointmentsYet')}
                        </p>
                    )}
                </div>

                {/* Outstanding balance */}
                <div className="flex items-center justify-between gap-2 px-3 py-2">
                    <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        {t('appointments.outstandingBalance')}
                    </span>
                    {context.outstanding_balance > 0 ? (
                        <span className="font-semibold text-red-600 dark:text-red-400">
                            {context.outstanding_balance.toLocaleString()}{' '}
                            {t('common.currency')}
                        </span>
                    ) : (
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {t('appointments.paid')}
                        </span>
                    )}
                </div>

                {/* Active treatment plans */}
                <div className="flex items-center justify-between gap-2 px-3 py-2">
                    <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        {t('appointments.activePlans')}
                    </span>
                    {context.active_plans_count > 0 ? (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-100 px-1.5 text-xs font-bold text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                            {context.active_plans_count}
                        </span>
                    ) : (
                        <span className="text-xs text-muted-foreground">
                            {t('appointments.none')}
                        </span>
                    )}
                </div>

                {/* Medical alerts */}
                {context.medical_alerts.length > 0 ? (
                    <div className="px-3 py-2">
                        <p className="mb-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                            {t('appointments.medicalAlerts')}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {context.medical_alerts.map((alert) => (
                                <span
                                    key={alert}
                                    className="inline-flex items-center rounded bg-red-100 px-1.5 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-red-200 dark:bg-red-900/40 dark:text-red-300 dark:ring-red-800"
                                >
                                    {alert}
                                </span>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center justify-between gap-2 px-3 py-2">
                        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                            {t('appointments.medicalAlerts')}
                        </span>
                        <span className="text-xs text-muted-foreground">
                            {t('appointments.none')}
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}
