import { Link } from '@inertiajs/react';
import { ClipboardList, Edit, FlaskConical, Trash2, Wrench } from 'lucide-react';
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
import { usePermissions } from '@/hooks/use-permissions';
import type { Laboratory } from '../types';

interface LabTableProps {
    labs: Laboratory[];
    onEdit: (lab: Laboratory) => void;
    onDelete: (lab: Laboratory) => void;
}

export function LabTable({ labs, onEdit, onDelete }: LabTableProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    if (labs.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <FlaskConical className="mb-3 size-12 opacity-30" />
                <p className="text-lg font-medium">{t('lab.noLabs')}</p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-xl border border-border/50 bg-card shadow-sm">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableHead className="font-semibold">
                            {t('lab.name')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('lab.contactPerson')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('lab.phone')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('lab.status')}
                        </TableHead>
                        <TableHead className="text-center font-semibold">
                            {t('lab.services')}
                        </TableHead>
                        <TableHead className="text-center font-semibold">
                            {t('lab.orders')}
                        </TableHead>
                        <TableHead className="text-center font-semibold">
                            {t('common.actions')}
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {labs.map((lab) => (
                        <TableRow key={lab.id}>
                            <TableCell>
                                <span className="font-medium">{lab.name}</span>
                            </TableCell>
                            <TableCell>
                                <span className="text-muted-foreground">
                                    {lab.contact_person || '—'}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span
                                    className="text-sm text-muted-foreground"
                                    dir="ltr"
                                >
                                    {lab.phone || '—'}
                                </span>
                            </TableCell>
                            <TableCell>
                                <Badge
                                    variant="outline"
                                    className={
                                        lab.is_active
                                            ? 'border-green-200 bg-green-100 text-xs font-medium text-green-700 dark:border-green-700 dark:bg-green-900/30 dark:text-green-300'
                                            : 'border-gray-200 bg-gray-100 text-xs font-medium text-gray-600 dark:border-gray-700 dark:bg-gray-900/30 dark:text-gray-400'
                                    }
                                >
                                    {lab.is_active
                                        ? t('lab.active')
                                        : t('lab.inactive')}
                                </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                                <span className="text-sm text-muted-foreground">
                                    {lab.services_count ?? 0}
                                </span>
                            </TableCell>
                            <TableCell className="text-center">
                                <span className="text-sm text-muted-foreground">
                                    {lab.orders_count ?? 0}
                                </span>
                            </TableCell>
                            <TableCell>
                                <div className="flex items-center justify-center gap-1">
                                    {can('lab.services.view') && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            asChild
                                            className="h-8 w-8 p-0 text-blue-600 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-900/20"
                                        >
                                            <Link
                                                href={`/laboratories/${lab.id}/services`}
                                                aria-label={t('lab.services')}
                                            >
                                                <Wrench className="size-4" />
                                            </Link>
                                        </Button>
                                    )}
                                    {can('lab.orders.view') && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            asChild
                                            className="h-8 w-8 p-0 text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-900/20"
                                        >
                                            <Link
                                                href={`/laboratories/${lab.id}/orders`}
                                                aria-label={t('lab.orders')}
                                            >
                                                <ClipboardList className="size-4" />
                                            </Link>
                                        </Button>
                                    )}
                                    {can('lab.edit') && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onEdit(lab)}
                                            className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-900/20"
                                            aria-label={t(
                                                'lab.editLaboratory',
                                            )}
                                        >
                                            <Edit className="size-4" />
                                        </Button>
                                    )}
                                    {can('lab.delete') && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onDelete(lab)}
                                            className="h-8 w-8 p-0 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                                            aria-label={t(
                                                'lab.deleteLaboratory',
                                            )}
                                        >
                                            <Trash2 className="size-4" />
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
