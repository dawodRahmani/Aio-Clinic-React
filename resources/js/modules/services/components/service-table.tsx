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
import type { Service } from '../types';

interface ServiceTableProps {
    services: Service[];
    onEdit: (service: Service) => void;
    onDelete: (service: Service) => void;
}

/** Services catalog table (code / name / base price / status / actions). */
export function ServiceTable({
    services,
    onEdit,
    onDelete,
}: ServiceTableProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    if (services.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <Wrench className="mb-3 size-12 opacity-30" />
                <p className="text-lg font-medium">
                    {t('service.no_services')}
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
                            {t('service.code')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('service.name')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('service.base_price')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('service.status')}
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
                                <span
                                    className="font-mono text-sm text-muted-foreground"
                                    dir="ltr"
                                >
                                    {service.code}
                                </span>
                            </TableCell>
                            <TableCell>
                                <div className="flex items-center gap-2">
                                    <span className="font-medium">
                                        {service.name}
                                    </span>
                                    <Badge
                                        variant="outline"
                                        className={
                                            service.scope === 'general'
                                                ? 'border-teal-200 bg-teal-50 text-[10px] font-semibold text-teal-700 dark:border-teal-800 dark:bg-teal-900/30 dark:text-teal-300'
                                                : 'border-blue-200 bg-blue-50 text-[10px] font-semibold text-blue-700 dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
                                        }
                                    >
                                        {t(
                                            service.scope === 'general'
                                                ? 'service.scope_general'
                                                : 'service.scope_specific',
                                        )}
                                    </Badge>
                                </div>
                                {service.description && (
                                    <p className="max-w-xs truncate text-xs text-muted-foreground">
                                        {service.description}
                                    </p>
                                )}
                            </TableCell>
                            <TableCell>
                                <span className="text-sm">
                                    {service.base_price.toLocaleString()}{' '}
                                    {t('common.currency')}
                                </span>
                            </TableCell>
                            <TableCell>
                                {service.is_active ? (
                                    <Badge
                                        variant="outline"
                                        className="border-green-200 bg-green-100 text-xs font-semibold text-green-800 dark:border-green-700 dark:bg-green-900/30 dark:text-green-300"
                                    >
                                        {t('service.active')}
                                    </Badge>
                                ) : (
                                    <Badge
                                        variant="outline"
                                        className="border-gray-200 bg-gray-100 text-xs font-semibold text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400"
                                    >
                                        {t('service.inactive')}
                                    </Badge>
                                )}
                            </TableCell>
                            <TableCell>
                                <div className="flex items-center justify-center gap-1">
                                    {can('service.edit') && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onEdit(service)}
                                            className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-900/20"
                                            aria-label={t(
                                                'service.edit_service',
                                            )}
                                        >
                                            <Edit className="size-4" />
                                        </Button>
                                    )}
                                    {can('service.delete') && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onDelete(service)}
                                            className="h-8 w-8 p-0 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                                            aria-label={t(
                                                'service.delete_service',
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
