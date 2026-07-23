import { ArrowDownToLine, ArrowRightLeft, ArrowUpFromLine } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatShamsiDateTime } from '@/lib/date';
import type { SupplyTransaction } from '../types';

interface SupplyTransactionTableProps {
    transactions: SupplyTransaction[];
}

/** Read-only stock movement history table. */
export function SupplyTransactionTable({
    transactions,
}: SupplyTransactionTableProps) {
    const { t } = useTranslation();

    if (transactions.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <ArrowRightLeft className="mb-3 size-12 opacity-30" />
                <p className="text-lg font-medium">
                    {t('supply.no_transactions')}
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
                            {t('supply.col_date')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('supply.col_item')}
                        </TableHead>
                        <TableHead className="text-center font-semibold">
                            {t('supply.col_type')}
                        </TableHead>
                        <TableHead className="text-center font-semibold">
                            {t('supply.col_qty')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('supply.col_total_cost')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('supply.col_notes')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('supply.col_by')}
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {transactions.map((tx) => (
                        <TableRow key={tx.id}>
                            <TableCell>
                                <span className="text-sm whitespace-nowrap text-muted-foreground">
                                    {formatShamsiDateTime(tx.created_at)}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span className="font-medium">
                                    {tx.item?.name ?? '—'}
                                </span>
                            </TableCell>
                            <TableCell className="text-center">
                                {tx.transaction_type === 'in' ? (
                                    <Badge
                                        variant="outline"
                                        className="border-green-200 bg-green-100 text-xs font-semibold text-green-800 dark:border-green-700 dark:bg-green-900/30 dark:text-green-300"
                                    >
                                        <ArrowDownToLine className="me-1 size-3" />
                                        {t('supply.type_in')}
                                    </Badge>
                                ) : (
                                    <Badge
                                        variant="outline"
                                        className="border-red-200 bg-red-100 text-xs font-semibold text-red-800 dark:border-red-700 dark:bg-red-900/30 dark:text-red-300"
                                    >
                                        <ArrowUpFromLine className="me-1 size-3" />
                                        {t('supply.type_out')}
                                    </Badge>
                                )}
                            </TableCell>
                            <TableCell className="text-center">
                                <span className="text-sm font-medium">
                                    {tx.quantity.toLocaleString()}
                                    {tx.item && (
                                        <span className="ms-1 text-xs text-muted-foreground">
                                            {t(`supply.unit_${tx.item.unit}`, {
                                                defaultValue: tx.item.unit,
                                            })}
                                        </span>
                                    )}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span className="text-sm">
                                    {tx.total_cost.toLocaleString()}{' '}
                                    {t('common.currency')}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span className="block max-w-xs truncate text-sm text-muted-foreground">
                                    {tx.notes || '—'}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span className="text-sm text-muted-foreground">
                                    {tx.creator?.name ?? '—'}
                                </span>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
