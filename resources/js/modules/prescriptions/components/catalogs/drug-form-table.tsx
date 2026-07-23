import { ChevronDown, ChevronUp, Edit, Layers, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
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
import type { DrugForm } from '@/modules/prescriptions/types';

interface DrugFormTableProps {
    forms: DrugForm[];
    onEdit: (form: DrugForm) => void;
    onDelete: (form: DrugForm) => void;
    onMove: (form: DrugForm, direction: 'up' | 'down') => void;
    /** Disable move buttons while a reorder request is in flight. */
    moving?: boolean;
}

/** Drug form catalog table with up/down manual reordering. */
export function DrugFormTable({
    forms,
    onEdit,
    onDelete,
    onMove,
    moving = false,
}: DrugFormTableProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const canManage = can('drug_forms.manage');

    if (forms.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center rounded-xl border border-border/50 bg-card py-16 text-muted-foreground shadow-sm">
                <Layers className="mb-3 size-12 opacity-30" />
                <p className="text-lg font-medium">
                    {t('drug_forms.noRecords')}
                </p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-xl border border-border/50 bg-card shadow-sm">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableHead className="w-16 font-semibold">#</TableHead>
                        <TableHead className="font-semibold">
                            {t('drug_forms.nameEn')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('drug_forms.nameDari')}
                        </TableHead>
                        {canManage && (
                            <TableHead className="text-center font-semibold">
                                {t('common.actions')}
                            </TableHead>
                        )}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {forms.map((form, index) => (
                        <TableRow key={form.id}>
                            <TableCell>
                                <span className="text-sm text-muted-foreground">
                                    {form.sort_order}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span className="font-medium" dir="ltr">
                                    {form.name}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span dir="rtl">{form.name_dari || '—'}</span>
                            </TableCell>
                            {canManage && (
                                <TableCell>
                                    <div className="flex items-center justify-center gap-1">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onMove(form, 'up')}
                                            disabled={moving || index === 0}
                                            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                                            aria-label={t('drug_forms.moveUp')}
                                        >
                                            <ChevronUp className="size-4" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onMove(form, 'down')}
                                            disabled={
                                                moving ||
                                                index === forms.length - 1
                                            }
                                            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                                            aria-label={t(
                                                'drug_forms.moveDown',
                                            )}
                                        >
                                            <ChevronDown className="size-4" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onEdit(form)}
                                            className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-900/20"
                                            aria-label={t(
                                                'drug_forms.editForm',
                                            )}
                                        >
                                            <Edit className="size-4" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onDelete(form)}
                                            className="h-8 w-8 p-0 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                                            aria-label={t(
                                                'drug_forms.deleteForm',
                                            )}
                                        >
                                            <Trash2 className="size-4" />
                                        </Button>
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
