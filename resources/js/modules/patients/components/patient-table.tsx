import { Link } from '@inertiajs/react';
import { Edit, Eye, UsersRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { usePermissions } from '@/hooks/use-permissions';
import { formatShamsiDate } from '@/lib/date';
import type { Patient } from '../types';

interface PatientTableProps {
    patients: Patient[];
    onEdit: (patient: Patient) => void;
}

const sexColors: Record<string, string> = {
    M: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-700',
    F: 'bg-pink-100 text-pink-700 border-pink-200 dark:bg-pink-900/30 dark:text-pink-300 dark:border-pink-700',
};

export function PatientTable({ patients, onEdit }: PatientTableProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    if (patients.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <UsersRound className="mb-3 size-12 opacity-30" />
                <p className="text-lg font-medium">
                    {t('patients.noPatients')}
                </p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-xl border border-border/50 bg-card shadow-sm">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableHead className="font-semibold">
                            {t('patients.patientNumber')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('patients.fullName')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('patients.fatherName')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('patients.sex')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('patients.age')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('patients.regDate')}
                        </TableHead>
                        <TableHead className="text-center font-semibold">
                            {t('common.actions')}
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {patients.map((patient) => (
                        <TableRow key={patient.id}>
                            <TableCell>
                                <span
                                    className="text-sm text-muted-foreground"
                                    dir="ltr"
                                >
                                    {patient.patient_number ??
                                        patient.patient_code}
                                </span>
                            </TableCell>
                            <TableCell>
                                <div className="flex items-center gap-3">
                                    <Avatar className="size-9 shadow-sm">
                                        {patient.photo_url && (
                                            <AvatarImage
                                                src={patient.photo_url}
                                                alt={patient.full_name}
                                                className="object-cover"
                                            />
                                        )}
                                        <AvatarFallback className="bg-gradient-to-br from-teal-500 to-emerald-600 text-sm font-bold text-white">
                                            {patient.full_name
                                                .charAt(0)
                                                .toUpperCase()}
                                        </AvatarFallback>
                                    </Avatar>
                                    <span className="font-medium">
                                        {patient.full_name}
                                    </span>
                                </div>
                            </TableCell>
                            <TableCell>
                                <span className="text-muted-foreground">
                                    {patient.father_name ||
                                        patient.surname ||
                                        '—'}
                                </span>
                            </TableCell>
                            <TableCell>
                                <Badge
                                    variant="outline"
                                    className={`text-xs font-medium ${sexColors[patient.sex] || ''}`}
                                >
                                    {patient.sex === 'M'
                                        ? t('patients.male')
                                        : t('patients.female')}
                                </Badge>
                            </TableCell>
                            <TableCell>
                                <span className="text-muted-foreground">
                                    {patient.age ?? '—'}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span className="text-sm text-muted-foreground">
                                    {formatShamsiDate(
                                        patient.reg_date ?? patient.created_at,
                                    )}
                                </span>
                            </TableCell>
                            <TableCell>
                                <div className="flex items-center justify-center gap-1">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        asChild
                                        className="h-8 w-8 p-0 text-teal-600 hover:bg-teal-50 hover:text-teal-700 dark:hover:bg-teal-900/20"
                                    >
                                        <Link
                                            href={`/patients/${patient.id}`}
                                            aria-label={t(
                                                'patients.viewProfile',
                                            )}
                                        >
                                            <Eye className="size-4" />
                                        </Link>
                                    </Button>
                                    {can('patient.edit') && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onEdit(patient)}
                                            className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-900/20"
                                            aria-label={t(
                                                'patients.editPatient',
                                            )}
                                        >
                                            <Edit className="size-4" />
                                        </Button>
                                    )}
                                </div>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
