import { Edit, Trash2, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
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
import { formatShamsiDate } from '@/lib/date';
import type { Doctor } from '../types';

interface DoctorTableProps {
    doctors: Doctor[];
    canEdit: boolean;
    canDelete: boolean;
    onEdit: (doctor: Doctor) => void;
    onDelete: (doctor: Doctor) => void;
}

export function DoctorTable({
    doctors,
    canEdit,
    canDelete,
    onEdit,
    onDelete,
}: DoctorTableProps) {
    const { t } = useTranslation();

    if (doctors.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <UserPlus className="mb-3 size-12 opacity-30" />
                <p className="text-lg font-medium">{t('doctors.noDoctors')}</p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-xl border border-border/50 bg-card shadow-sm">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableHead className="font-semibold">
                            {t('doctors.name')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('doctors.phone')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('doctors.email')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('doctors.createdAt')}
                        </TableHead>
                        {(canEdit || canDelete) && (
                            <TableHead className="text-center font-semibold">
                                {t('doctors.actions')}
                            </TableHead>
                        )}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {doctors.map((doctor) => (
                        <TableRow key={doctor.id} className="group">
                            <TableCell>
                                <div className="flex items-center gap-3">
                                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 text-sm font-bold text-white shadow-sm">
                                        {doctor.name.charAt(0).toUpperCase()}
                                    </div>
                                    <span className="font-medium">
                                        {doctor.name}
                                    </span>
                                    {!doctor.is_active && (
                                        <Badge
                                            variant="outline"
                                            className="border-red-200 text-xs text-red-600 dark:border-red-700 dark:text-red-400"
                                        >
                                            {t('doctors.inactive')}
                                        </Badge>
                                    )}
                                </div>
                            </TableCell>
                            <TableCell>
                                <span
                                    className="text-muted-foreground"
                                    dir="ltr"
                                >
                                    {doctor.phone || '—'}
                                </span>
                            </TableCell>
                            <TableCell>
                                {doctor.has_login && doctor.email ? (
                                    <span
                                        className="text-muted-foreground"
                                        dir="ltr"
                                    >
                                        {doctor.email}
                                    </span>
                                ) : (
                                    <Badge
                                        variant="outline"
                                        className="text-xs text-muted-foreground italic"
                                    >
                                        {t('doctors.noLogin')}
                                    </Badge>
                                )}
                            </TableCell>
                            <TableCell>
                                <span
                                    className="text-sm text-muted-foreground"
                                    dir="ltr"
                                >
                                    {doctor.created_at
                                        ? formatShamsiDate(doctor.created_at)
                                        : '—'}
                                </span>
                            </TableCell>
                            {(canEdit || canDelete) && (
                                <TableCell>
                                    <div className="flex items-center justify-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                                        {canEdit && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => onEdit(doctor)}
                                                aria-label={t(
                                                    'doctors.editDoctor',
                                                )}
                                                className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-900/20"
                                            >
                                                <Edit className="size-4" />
                                            </Button>
                                        )}
                                        {canDelete && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => onDelete(doctor)}
                                                aria-label={t(
                                                    'doctors.deleteDoctor',
                                                )}
                                                className="h-8 w-8 p-0 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        )}
                                    </div>
                                </TableCell>
                            )}
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
