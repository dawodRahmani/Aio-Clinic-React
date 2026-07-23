import { Link } from '@inertiajs/react';
import { ClipboardList, Edit, Eye } from 'lucide-react';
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
import { formatShamsiDate } from '@/lib/date';
import type { LabOrder } from '../types';
import { OrderStatusBadge } from './order-status-badge';

interface OrderTableProps {
    laboratoryId: number;
    orders: LabOrder[];
}

export function OrderTable({ laboratoryId, orders }: OrderTableProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    const money = (amount: number) =>
        `${amount.toLocaleString()} ${t('common.currency')}`;

    if (orders.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <ClipboardList className="mb-3 size-12 opacity-30" />
                <p className="text-lg font-medium">{t('lab.noOrders')}</p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-xl border border-border/50 bg-card shadow-sm">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableHead className="font-semibold">
                            {t('lab.orderNumber')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('lab.patient')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('lab.orderDate')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('lab.status')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('lab.total')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('lab.paid')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('lab.balance')}
                        </TableHead>
                        <TableHead className="text-center font-semibold">
                            {t('common.actions')}
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {orders.map((order) => (
                        <TableRow key={order.id}>
                            <TableCell>
                                <span
                                    className="text-sm font-medium"
                                    dir="ltr"
                                >
                                    {order.order_number}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span className="font-medium">
                                    {order.patient?.full_name ?? '—'}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span className="text-sm text-muted-foreground">
                                    {formatShamsiDate(order.order_date)}
                                </span>
                            </TableCell>
                            <TableCell>
                                <OrderStatusBadge status={order.status} />
                            </TableCell>
                            <TableCell>
                                <span className="text-sm font-medium">
                                    {money(order.total_amount)}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span className="text-sm text-emerald-600 dark:text-emerald-400">
                                    {money(order.paid_amount)}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span
                                    className={`text-sm ${
                                        order.balance_due > 0
                                            ? 'font-medium text-red-600 dark:text-red-400'
                                            : 'text-muted-foreground'
                                    }`}
                                >
                                    {money(order.balance_due)}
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
                                            href={`/laboratories/${laboratoryId}/orders/${order.id}`}
                                            aria-label={t('lab.showOrder')}
                                        >
                                            <Eye className="size-4" />
                                        </Link>
                                    </Button>
                                    {can('lab.orders.edit') && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            asChild
                                            className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-900/20"
                                        >
                                            <Link
                                                href={`/laboratories/${laboratoryId}/orders/${order.id}/edit`}
                                                aria-label={t('lab.editOrder')}
                                            >
                                                <Edit className="size-4" />
                                            </Link>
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
