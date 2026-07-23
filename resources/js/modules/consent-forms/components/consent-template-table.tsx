import { Edit, FileText, Trash2 } from 'lucide-react';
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
import { formatShamsiDate } from '@/lib/date';
import type { ConsentTemplate } from '../types';

interface ConsentTemplateTableProps {
    templates: ConsentTemplate[];
    onEdit: (template: ConsentTemplate) => void;
    onDelete: (template: ConsentTemplate) => void;
}

/** Consent-form templates list (name / procedure / status / created / actions). */
export function ConsentTemplateTable({
    templates,
    onEdit,
    onDelete,
}: ConsentTemplateTableProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    if (templates.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center rounded-xl border border-border/50 bg-card py-16 text-muted-foreground shadow-sm">
                <FileText className="mb-3 size-12 opacity-30" />
                <p className="text-lg font-medium">
                    {t('consent.no_templates')}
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
                            {t('consent.name_col')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('consent.procedure_type')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('consent.status')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('consent.created')}
                        </TableHead>
                        <TableHead className="text-center font-semibold">
                            {t('common.actions')}
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {templates.map((template) => (
                        <TableRow key={template.id}>
                            <TableCell>
                                <span className="font-medium">
                                    {template.name}
                                </span>
                            </TableCell>
                            <TableCell>
                                {template.procedure_type ? (
                                    <Badge
                                        variant="outline"
                                        className="border-blue-200 bg-blue-100 text-xs font-medium text-blue-700 dark:border-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                                    >
                                        {t(
                                            `consent.procedure_${template.procedure_type}`,
                                        )}
                                    </Badge>
                                ) : (
                                    <span className="text-xs text-muted-foreground">
                                        —
                                    </span>
                                )}
                            </TableCell>
                            <TableCell>
                                {template.is_active ? (
                                    <Badge
                                        variant="outline"
                                        className="border-green-200 bg-green-100 text-xs font-semibold text-green-800 dark:border-green-700 dark:bg-green-900/30 dark:text-green-300"
                                    >
                                        {t('consent.active')}
                                    </Badge>
                                ) : (
                                    <Badge
                                        variant="outline"
                                        className="border-gray-200 bg-gray-100 text-xs font-semibold text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400"
                                    >
                                        {t('consent.inactive')}
                                    </Badge>
                                )}
                            </TableCell>
                            <TableCell>
                                <span className="text-xs text-muted-foreground">
                                    {formatShamsiDate(template.created_at)}
                                </span>
                            </TableCell>
                            <TableCell>
                                <div className="flex items-center justify-center gap-1">
                                    {can('consent_forms.edit') && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onEdit(template)}
                                            className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-900/20"
                                            aria-label={t(
                                                'consent.edit_template',
                                            )}
                                        >
                                            <Edit className="size-4" />
                                        </Button>
                                    )}
                                    {can('consent_forms.delete') && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onDelete(template)}
                                            className="h-8 w-8 p-0 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                                            aria-label={t(
                                                'consent.delete_template',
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
