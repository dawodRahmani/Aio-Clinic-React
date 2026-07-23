import { Link } from '@inertiajs/react';
import { UsersRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { RecentPatient } from '../types';

interface Props {
    patients: RecentPatient[];
}

/** Recent-patients activity card (DCMIS dashboard parity). */
export function RecentPatientsCard({ patients }: Props) {
    const { t } = useTranslation();

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-base font-semibold">
                    {t('dashboard.recentPatients')}
                </CardTitle>
                <Link
                    href="/patients"
                    className="text-sm text-primary hover:underline"
                >
                    {t('dashboard.viewAll')}
                </Link>
            </CardHeader>
            <CardContent className="space-y-1">
                {patients.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
                        <UsersRound className="size-6 opacity-50" />
                        <p className="text-sm">
                            {t('dashboard.noRecentPatients')}
                        </p>
                    </div>
                ) : (
                    patients.map((patient) => (
                        <Link
                            key={patient.id}
                            href={`/patients/${patient.id}`}
                            className="flex items-center gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-muted/60"
                        >
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-violet-500 text-sm font-semibold text-white">
                                {(patient.full_name || 'P')
                                    .trim()
                                    .charAt(0)
                                    .toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">
                                    {patient.full_name}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                    {patient.patient_code ?? '—'}
                                    {patient.phone ? ` · ${patient.phone}` : ''}
                                </p>
                            </div>
                            {patient.formatted_date && (
                                <span className="shrink-0 text-xs text-muted-foreground">
                                    {patient.formatted_date}
                                </span>
                            )}
                        </Link>
                    ))
                )}
            </CardContent>
        </Card>
    );
}
