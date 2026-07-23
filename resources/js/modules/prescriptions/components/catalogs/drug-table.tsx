import { Edit, Pill, Trash2 } from 'lucide-react';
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
import type { Drug } from '@/modules/prescriptions/types';

interface DrugTableProps {
    drugs: Drug[];
    onEdit: (drug: Drug) => void;
    onDelete: (drug: Drug) => void;
}

/** Drug catalog table: Brand, Generic, Form, Strength + gated actions. */
export function DrugTable({ drugs, onEdit, onDelete }: DrugTableProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    const showActions = can('drugs.edit') || can('drugs.delete');

    if (drugs.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center rounded-xl border border-border/50 bg-card py-16 text-muted-foreground shadow-sm">
                <Pill className="mb-3 size-12 opacity-30" />
                <p className="text-lg font-medium">{t('drugs.noRecords')}</p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-xl border border-border/50 bg-card shadow-sm">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableHead className="font-semibold">
                            {t('drugs.brandName')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('drugs.genericName')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('drugs.form')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('drugs.strength')}
                        </TableHead>
                        {showActions && (
                            <TableHead className="text-center font-semibold">
                                {t('common.actions')}
                            </TableHead>
                        )}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {drugs.map((drug) => (
                        <TableRow key={drug.id}>
                            <TableCell>
                                <span className="font-medium">{drug.name}</span>
                            </TableCell>
                            <TableCell>
                                <span className="text-muted-foreground">
                                    {drug.generic_name || '—'}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span className="text-muted-foreground">
                                    {drug.form || '—'}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span
                                    className="text-muted-foreground"
                                    dir="ltr"
                                >
                                    {drug.strength || '—'}
                                </span>
                            </TableCell>
                            {showActions && (
                                <TableCell>
                                    <div className="flex items-center justify-center gap-1">
                                        {can('drugs.edit') && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => onEdit(drug)}
                                                className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-900/20"
                                                aria-label={t('drugs.editDrug')}
                                            >
                                                <Edit className="size-4" />
                                            </Button>
                                        )}
                                        {can('drugs.delete') && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => onDelete(drug)}
                                                className="h-8 w-8 p-0 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                                                aria-label={t(
                                                    'drugs.deleteDrug',
                                                )}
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
