import { FileDown, Pencil, Trash2, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/hooks/use-permissions';
import type { PatientProfile } from '../types/profile';
import { PatientReportDialog } from './patient-report-dialog';

interface PatientProfileHeaderProps {
    patient: PatientProfile;
    onEdit: () => void;
    onDelete: () => void;
}

export function PatientProfileHeader({
    patient,
    onEdit,
    onDelete,
}: PatientProfileHeaderProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const [reportOpen, setReportOpen] = useState(false);

    return (
        <div>
            {/* Gradient banner */}
            <div className="h-24 bg-gradient-to-l from-teal-500 via-emerald-600 to-cyan-600 sm:h-28" />

            <div className="px-4 pb-6 sm:px-6">
                {/* Avatar overlapping the banner */}
                <div className="-mt-12 flex justify-center sm:-mt-14 md:justify-start">
                    <div className="flex size-24 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-muted to-muted/60 shadow-md ring-4 ring-card sm:size-28">
                        {patient.photo_url ? (
                            <img
                                src={patient.photo_url}
                                alt={patient.full_name}
                                className="size-full object-cover"
                            />
                        ) : (
                            <UserRound className="size-14 text-muted-foreground/50" />
                        )}
                    </div>
                </div>

                {/* Identity + actions */}
                <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="text-center md:text-start">
                        <h1 className="text-2xl font-bold">
                            {patient.full_name}
                        </h1>
                        {patient.father_name && (
                            <p className="mt-0.5 text-sm text-muted-foreground">
                                {t('patients.fatherName')}:{' '}
                                {patient.father_name}
                            </p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center justify-center gap-2 md:justify-start">
                            {patient.patient_number && (
                                <Badge className="border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300">
                                    {t('patients.patientNumber')}{' '}
                                    <span dir="ltr">
                                        {patient.patient_number}
                                    </span>
                                </Badge>
                            )}
                            <Badge
                                variant="secondary"
                                className="text-muted-foreground"
                            >
                                <span dir="ltr">{patient.patient_code}</span>
                            </Badge>
                            <Badge
                                className={
                                    patient.sex === 'M'
                                        ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-900/40 dark:text-blue-300'
                                        : 'border-pink-200 bg-pink-50 text-pink-700 dark:border-pink-800 dark:bg-pink-900/40 dark:text-pink-300'
                                }
                            >
                                {patient.sex === 'M'
                                    ? t('patients.male')
                                    : t('patients.female')}
                            </Badge>
                            {patient.age != null && (
                                <Badge
                                    variant="secondary"
                                    className="text-muted-foreground"
                                >
                                    {patient.age} {t('patients.years')}
                                </Badge>
                            )}
                        </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center justify-center gap-2 md:justify-end">
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setReportOpen(true)}
                            className="border-blue-200 text-blue-600 hover:bg-blue-50 hover:text-blue-700 dark:border-blue-800 dark:text-blue-400 dark:hover:bg-blue-900/30"
                        >
                            <FileDown className="me-1.5 size-4" />
                            {t('patient_report.download_records')}
                        </Button>
                        {can('patient.edit') && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={onEdit}
                            >
                                <Pencil className="me-1.5 size-4" />
                                {t('common.edit')}
                            </Button>
                        )}
                        {can('patient.delete') && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={onDelete}
                                className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/30"
                            >
                                <Trash2 className="me-1.5 size-4" />
                                {t('common.delete')}
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            <PatientReportDialog
                open={reportOpen}
                onClose={() => setReportOpen(false)}
                patientId={patient.id}
                plans={patient.treatment_plans}
            />
        </div>
    );
}
