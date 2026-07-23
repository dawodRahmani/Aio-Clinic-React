import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    CheckCircle2,
    FlaskConical,
    Pencil,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import { formatShamsiDate, formatShamsiDateTime } from '@/lib/date';
import { OrderPayments } from '@/modules/labs/components/order-payments';
import type { LabOrderDetail, LabOrderStatus } from '@/modules/labs/types';
import type { BreadcrumbItem } from '@/types';

interface LaboratorySummary {
    id: number;
    name: string;
    discount_percentage: number;
    payment_terms: number;
    is_active: boolean;
}

interface Props extends Record<string, unknown> {
    laboratory: LaboratorySummary;
    order: LabOrderDetail;
    statuses: LabOrderStatus[];
}

const STATUS_BADGE_CLASSES: Record<LabOrderStatus, string> = {
    pending:
        'border-transparent bg-yellow-100 text-yellow-800 dark:bg-yellow-900/60 dark:text-yellow-200',
    sent_for_confirmation:
        'border-transparent bg-purple-100 text-purple-800 dark:bg-purple-900/60 dark:text-purple-200',
    in_progress:
        'border-transparent bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200',
    completed:
        'border-transparent bg-green-100 text-green-800 dark:bg-green-900/60 dark:text-green-200',
    delivered:
        'border-transparent bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200',
    cancelled:
        'border-transparent bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-200',
};

function OrderStatusBadge({ status }: { status: LabOrderStatus }) {
    const { t } = useTranslation();

    return (
        <Badge className={STATUS_BADGE_CLASSES[status] ?? ''}>
            {t(`lab.statuses.${status}`)}
        </Badge>
    );
}

export default function LabOrderShow() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { laboratory, order } = usePage<Props>().props;
    const currency = t('common.currency');

    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [delivering, setDelivering] = useState(false);

    const ordersUrl = `/laboratories/${laboratory.id}/orders`;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('lab.title'), href: '/laboratories' },
        { title: laboratory.name, href: ordersUrl },
        { title: order.order_number, href: `${ordersUrl}/${order.id}` },
    ];

    const formatMoney = (value: number) =>
        `${Number(value ?? 0).toLocaleString()} ${currency}`;

    const canMarkDelivered =
        can('lab.orders.edit') &&
        order.status !== 'delivered' &&
        order.status !== 'cancelled';

    const handleMarkDelivered = () => {
        setDelivering(true);
        router.post(
            `/lab-orders/${order.id}/deliver`,
            {},
            {
                preserveScroll: true,
                onSuccess: () =>
                    toast.success(t('lab.order_delivered_successfully')),
                onFinish: () => setDelivering(false),
            },
        );
    };

    /**
     * The destroy action redirects "back" — which would be this (now deleted)
     * order's page — so the delete is sent directly and the browser is then
     * pointed at the lab's orders list.
     */
    const handleDeleteConfirm = async () => {
        setDeleting(true);

        try {
            const xsrf = document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? '';
            const response = await fetch(`/lab-orders/${order.id}`, {
                method: 'DELETE',
                // Don't follow the "back" redirect — it points at this
                // now-deleted page. An opaque redirect means success.
                redirect: 'manual',
                headers: {
                    'X-XSRF-TOKEN': decodeURIComponent(xsrf),
                    'X-Requested-With': 'XMLHttpRequest',
                    Accept: 'application/json',
                },
            });

            if (!response.ok && response.type !== 'opaqueredirect') {
                throw new Error(`Delete failed (${response.status})`);
            }

            toast.success(t('lab.order_deleted_successfully'));
            router.visit(ordersUrl, { replace: true });
        } catch {
            toast.error(t('common.retry'));
            setDeleting(false);
        }
    };

    const totals: { label: string; value: number; emphasis?: boolean }[] = [
        { label: t('lab.subtotal'), value: order.subtotal },
        { label: t('lab.discount'), value: order.discount_amount },
        { label: t('lab.total'), value: order.total_amount, emphasis: true },
        { label: t('lab.paid_amount'), value: order.paid_amount },
        { label: t('lab.balance_due'), value: order.balance_due, emphasis: true },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`${t('lab.order_number')} ${order.order_number}`} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-md">
                            <FlaskConical className="size-5" />
                        </div>
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="text-xl font-bold" dir="ltr">
                                    {order.order_number}
                                </h1>
                                <OrderStatusBadge status={order.status} />
                            </div>
                            <p className="text-sm text-muted-foreground">
                                {laboratory.name}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="outline" asChild>
                            <Link href={ordersUrl}>
                                <ArrowRight className="size-4 me-2 rtl:rotate-0 ltr:rotate-180" />
                                {t('common.back')}
                            </Link>
                        </Button>

                        {can('lab.orders.edit') && (
                            <Button variant="outline" asChild>
                                <Link href={`${ordersUrl}/${order.id}/edit`}>
                                    <Pencil className="size-4 me-2" />
                                    {t('common.edit')}
                                </Link>
                            </Button>
                        )}

                        {canMarkDelivered && (
                            <Button
                                className="bg-emerald-600 text-white hover:bg-emerald-700"
                                onClick={handleMarkDelivered}
                                disabled={delivering}
                            >
                                <CheckCircle2 className="size-4 me-2" />
                                {t('lab.mark_delivered')}
                            </Button>
                        )}

                        {can('lab.orders.delete') && (
                            <Button
                                variant="destructive"
                                onClick={() => setDeleteOpen(true)}
                            >
                                <Trash2 className="size-4 me-2" />
                                {t('common.delete')}
                            </Button>
                        )}
                    </div>
                </div>

                {/* Order info */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            {t('lab.order_information')}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                            <div>
                                <dt className="text-xs text-muted-foreground">
                                    {t('lab.patient')}
                                </dt>
                                <dd className="mt-1 text-sm font-medium">
                                    {order.patient ? (
                                        <Link
                                            href={`/patients/${order.patient.id}`}
                                            className="text-primary hover:underline"
                                        >
                                            {order.patient.full_name}
                                            {order.patient.patient_code
                                                ? ` (${order.patient.patient_code})`
                                                : ''}
                                        </Link>
                                    ) : (
                                        '—'
                                    )}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs text-muted-foreground">
                                    {t('lab.order_date')}
                                </dt>
                                <dd className="mt-1 text-sm font-medium">
                                    {formatShamsiDate(order.order_date)}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs text-muted-foreground">
                                    {t('lab.due_date')}
                                </dt>
                                <dd className="mt-1 text-sm font-medium">
                                    {formatShamsiDate(order.due_date)}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs text-muted-foreground">
                                    {t('lab.delivery_date')}
                                </dt>
                                <dd className="mt-1 text-sm font-medium">
                                    {formatShamsiDate(order.delivery_date)}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs text-muted-foreground">
                                    {t('lab.status')}
                                </dt>
                                <dd className="mt-1">
                                    <OrderStatusBadge status={order.status} />
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs text-muted-foreground">
                                    {t('lab.created_by')}
                                </dt>
                                <dd className="mt-1 text-sm font-medium">
                                    {order.created_by_name || '—'}
                                    <span className="ms-2 text-xs text-muted-foreground">
                                        {formatShamsiDateTime(order.created_at)}
                                    </span>
                                </dd>
                            </div>
                            {order.notes && (
                                <div className="sm:col-span-2 lg:col-span-3">
                                    <dt className="text-xs text-muted-foreground">
                                        {t('lab.notes')}
                                    </dt>
                                    <dd className="mt-1 text-sm whitespace-pre-wrap">
                                        {order.notes}
                                    </dd>
                                </div>
                            )}
                        </dl>
                    </CardContent>
                </Card>

                {/* Items */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">{t('lab.items')}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {order.items.length === 0 ? (
                            <p className="py-6 text-center text-sm text-muted-foreground">
                                {t('lab.no_items')}
                            </p>
                        ) : (
                            <div className="overflow-x-auto rounded-xl border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="text-start">
                                                {t('lab.service')}
                                            </TableHead>
                                            <TableHead className="text-start">
                                                {t('lab.teeth')}
                                            </TableHead>
                                            <TableHead className="text-start">
                                                {t('lab.qty')}
                                            </TableHead>
                                            <TableHead className="text-start">
                                                {t('lab.unit_price')}
                                            </TableHead>
                                            <TableHead className="text-start">
                                                {t('lab.total')}
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {order.items.map((item) => (
                                            <TableRow key={item.id}>
                                                <TableCell className="font-medium">
                                                    {item.service_name || '—'}
                                                </TableCell>
                                                <TableCell>
                                                    {item.tooth_numbers || '—'}
                                                </TableCell>
                                                <TableCell>{item.quantity}</TableCell>
                                                <TableCell>
                                                    {formatMoney(item.unit_price)}
                                                </TableCell>
                                                <TableCell className="font-medium">
                                                    {formatMoney(item.total_price)}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        )}

                        {/* Totals */}
                        <div className="ms-auto w-full max-w-sm space-y-1.5">
                            {totals.map((row) => (
                                <div
                                    key={row.label}
                                    className={`flex items-center justify-between text-sm ${
                                        row.emphasis
                                            ? 'border-t pt-1.5 font-bold'
                                            : 'text-muted-foreground'
                                    }`}
                                >
                                    <span>{row.label}</span>
                                    <span>{formatMoney(row.value)}</span>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {/* Payments */}
                <OrderPayments order={order} />
            </div>

            {/* Delete confirmation */}
            <Dialog
                open={deleteOpen}
                onOpenChange={(open) => !open && !deleting && setDeleteOpen(false)}
            >
                <DialogContent className="sm:max-w-[420px]">
                    <DialogHeader>
                        <DialogTitle>{t('lab.delete_order')}</DialogTitle>
                        <DialogDescription>
                            {t('lab.delete_order_confirm')}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2 pt-2">
                        <Button
                            variant="outline"
                            onClick={() => setDeleteOpen(false)}
                            disabled={deleting}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleDeleteConfirm}
                            disabled={deleting}
                        >
                            {t('common.delete')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
