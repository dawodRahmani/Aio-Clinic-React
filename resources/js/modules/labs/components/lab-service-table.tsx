import { Edit, Trash2, Wrench } from 'lucide-react';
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
import type { LabService } from '../types';

interface LabServiceTableProps {
    services: LabService[];
    onEdit: (service: LabService) => void;
    onDelete: (service: LabService) => void;
}

export function LabServiceTable({
    services,
    onEdit,
    onDelete,
}: LabServiceTableProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    const money = (amount: number) =>
        `${amount.toLocaleString()} ${t('common.currency')}`;

    if (services.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <Wrench className="mb-3 size-12 opacity-30" />
                <p className="text-lg font-medium">{t('lab.noServices')}</p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-xl border border-border/50 bg-card shadow-sm">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableHead className="font-semibold">
                            {t('lab.serviceName')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('lab.serviceCode')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('lab.unitPrice')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('lab.estimatedDays')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('lab.status')}
                        </TableHead>
                        <TableHead className="text-center font-semibold">
                            {t('common.actions')}
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {services.map((service) => (
                        <TableRow key={service.id}>
                            <TableCell>
                                <span className="font-medium">
                                    {service.service_name}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span
                                    className="text-sm text-muted-foreground"
                                    dir="ltr"
                                >
                                    {service.service_code || '—'}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span className="text-sm font-medium">
                                    {money(service.unit_price)}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span className="text-sm text-muted-foreground">
                                    {service.estimated_days}
                                </span>
                            </TableCell>
                            <TableCell>
                                <Badge
                                    variant="outline"
                                    className={
                                        service.is_active
                                            ? 'border-green-200 bg-green-100 text-xs font-medium text-green-700 dark:border-green-700 dark:bg-green-900/30 dark:text-green-300'
                                            : 'border-gray-200 bg-gray-100 text-xs font-medium text-gray-600 dark:border-gray-700 dark:bg-gray-900/30 dark:text-gray-400'
                                    }
                                >
                                    {service.is_active
                                        ? t('lab.active')
                                        : t('lab.inactive')}
                                </Badge>
                            </TableCell>
                            <TableCell>
                                <div className="flex items-center justify-center gap-1">
                                    {can('lab.services.edit') && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onEdit(service)}
                                            className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-900/20"
                                            aria-label={t('lab.editService')}
                                        >
                                            <Edit className="size-4" />
                                        </Button>
                                    )}
                                    {can('lab.services.delete') && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onDelete(service)}
                                            className="h-8 w-8 p-0 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                                            aria-label={t('lab.deleteService')}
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
