import {
    Archive,
    Edit,
    MinusCircle,
    PlusCircle,
    Trash2,
    TriangleAlert,
} from 'lucide-react';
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
import type { SupplyItem } from '../types';

interface SupplyItemTableProps {
    items: SupplyItem[];
    onStockIn: (item: SupplyItem) => void;
    onStockOut: (item: SupplyItem) => void;
    onEdit: (item: SupplyItem) => void;
    onDelete: (item: SupplyItem) => void;
}

/** Supply items table with stock-in / stock-out / edit / delete actions. */
export function SupplyItemTable({
    items,
    onStockIn,
    onStockOut,
    onEdit,
    onDelete,
}: SupplyItemTableProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    if (items.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <Archive className="mb-3 size-12 opacity-30" />
                <p className="text-lg font-medium">{t('supply.no_items')}</p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-xl border border-border/50 bg-card shadow-sm">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableHead className="font-semibold">
                            {t('supply.col_name')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('supply.col_category')}
                        </TableHead>
                        <TableHead className="text-center font-semibold">
                            {t('supply.col_current_stock')}
                        </TableHead>
                        <TableHead className="text-center font-semibold">
                            {t('supply.col_min_level')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('supply.col_unit')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('supply.col_unit_cost')}
                        </TableHead>
                        <TableHead className="text-center font-semibold">
                            {t('supply.col_status')}
                        </TableHead>
                        <TableHead className="text-center font-semibold">
                            {t('common.actions')}
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {items.map((item) => (
                        <TableRow key={item.id}>
                            <TableCell>
                                <span className="font-medium">{item.name}</span>
                                {item.supplier && (
                                    <p className="text-xs text-muted-foreground">
                                        {item.supplier}
                                    </p>
                                )}
                            </TableCell>
                            <TableCell>
                                <span className="text-sm text-muted-foreground">
                                    {item.category
                                        ? t(`supply.cat_${item.category}`, {
                                              defaultValue: item.category,
                                          })
                                        : '—'}
                                </span>
                            </TableCell>
                            <TableCell className="text-center">
                                <span
                                    className={`inline-flex items-center gap-1 text-sm font-semibold ${
                                        item.is_low_stock
                                            ? 'text-red-600 dark:text-red-400'
                                            : ''
                                    }`}
                                >
                                    {item.current_stock.toLocaleString()}
                                    {item.is_low_stock && (
                                        <TriangleAlert className="size-3.5 text-red-500" />
                                    )}
                                </span>
                            </TableCell>
                            <TableCell className="text-center">
                                <span className="text-sm text-muted-foreground">
                                    {item.min_stock_level.toLocaleString()}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span className="text-sm text-muted-foreground">
                                    {t(`supply.unit_${item.unit}`, {
                                        defaultValue: item.unit,
                                    })}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span className="text-sm">
                                    {item.unit_cost.toLocaleString()}{' '}
                                    {t('common.currency')}
                                </span>
                            </TableCell>
                            <TableCell className="text-center">
                                {item.is_active ? (
                                    <Badge
                                        variant="outline"
                                        className="border-green-200 bg-green-100 text-xs font-semibold text-green-800 dark:border-green-700 dark:bg-green-900/30 dark:text-green-300"
                                    >
                                        {t('supply.active')}
                                    </Badge>
                                ) : (
                                    <Badge
                                        variant="outline"
                                        className="border-gray-200 bg-gray-100 text-xs font-semibold text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400"
                                    >
                                        {t('supply.inactive')}
                                    </Badge>
                                )}
                            </TableCell>
                            <TableCell>
                                <div className="flex flex-wrap items-center justify-center gap-1">
                                    {can('supply_inventory.edit') && (
                                        <>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => onStockIn(item)}
                                                className="h-8 px-2 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-900/20"
                                                title={t('supply.stock_in')}
                                            >
                                                <PlusCircle className="me-1 size-4" />
                                                <span className="text-xs">
                                                    {t('supply.stock_in_short')}
                                                </span>
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => onStockOut(item)}
                                                className="h-8 px-2 text-orange-600 hover:bg-orange-50 hover:text-orange-700 dark:hover:bg-orange-900/20"
                                                title={t('supply.stock_out')}
                                            >
                                                <MinusCircle className="me-1 size-4" />
                                                <span className="text-xs">
                                                    {t(
                                                        'supply.stock_out_short',
                                                    )}
                                                </span>
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => onEdit(item)}
                                                className="h-8 w-8 p-0 text-blue-600 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-900/20"
                                                aria-label={t(
                                                    'supply.edit_item',
                                                )}
                                            >
                                                <Edit className="size-4" />
                                            </Button>
                                        </>
                                    )}
                                    {can('supply_inventory.delete') && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onDelete(item)}
                                            className="h-8 w-8 p-0 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                                            aria-label={t('supply.delete_item')}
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
