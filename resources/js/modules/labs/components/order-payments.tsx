import { useForm } from '@inertiajs/react';
import { Banknote, Plus, Printer, ReceiptText } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/hooks/use-permissions';
import { formatShamsiDate } from '@/lib/date';
import { toEnglishDigits } from '@/lib/persian-digits';
import type { LabOrderDetail } from '@/modules/labs/types';

interface OrderPaymentsProps {
    order: LabOrderDetail;
}

/**
 * Payments panel of the lab-order detail page (ported from DCMIS
 * lab-order-payments.blade.php): summary tiles, payment history table,
 * record-payment dialog and print actions.
 */
export function OrderPayments({ order }: OrderPaymentsProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const currency = t('common.currency');

    const [dialogOpen, setDialogOpen] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm({
        amount: '',
        notes: '',
    });

    const formatMoney = (value: number) =>
        `${Number(value ?? 0).toLocaleString()} ${currency}`;

    const parsedAmount = parseFloat(toEnglishDigits(data.amount));
    const amountValid = !isNaN(parsedAmount) && parsedAmount > 0;
    const exceedsBalance = amountValid && parsedAmount > order.balance_due;

    const openDialog = () => {
        reset();
        setDialogOpen(true);
    };

    const closeDialog = () => {
        setDialogOpen(false);
        reset();
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!amountValid || exceedsBalance) {
            return;
        }

        post(`/lab-orders/${order.id}/payments`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(t('lab.payment_recorded_successfully'));
                closeDialog();
            },
        });
    };

    const openPaymentsReport = () => {
        window.open(`/lab-orders/${order.id}/payments-report`, '_blank');
    };

    const openInvoice = (paymentId: number) => {
        window.open(`/lab-payments/${paymentId}/invoice`, '_blank');
    };

    return (
        <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                    <Banknote className="size-4 text-emerald-600" />
                    {t('lab.payments')}
                </CardTitle>

                <div className="flex flex-wrap items-center gap-2">
                    {order.payments.length > 0 && (
                        <Button variant="outline" size="sm" onClick={openPaymentsReport}>
                            <Printer className="size-4 me-2" />
                            {t('lab.print_report')}
                        </Button>
                    )}

                    {can('lab.orders.payments.create') &&
                        (order.balance_due > 0 ? (
                            <Button
                                size="sm"
                                className="bg-emerald-600 text-white hover:bg-emerald-700"
                                onClick={openDialog}
                            >
                                <Plus className="size-4 me-2" />
                                {t('lab.record_payment')}
                            </Button>
                        ) : (
                            <Badge className="border-transparent bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200">
                                {t('lab.fully_paid')}
                            </Badge>
                        ))}
                </div>
            </CardHeader>

            <CardContent className="space-y-4">
                {/* Summary tiles */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950/40">
                        <p className="text-xs text-blue-800 dark:text-blue-300">
                            {t('lab.total_amount')}
                        </p>
                        <p className="mt-1 text-xl font-bold text-blue-900 dark:text-blue-100">
                            {formatMoney(order.total_amount)}
                        </p>
                    </div>
                    <div className="rounded-xl border bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
                        <p className="text-xs text-emerald-800 dark:text-emerald-300">
                            {t('lab.paid_amount')}
                        </p>
                        <p className="mt-1 text-xl font-bold text-emerald-900 dark:text-emerald-100">
                            {formatMoney(order.paid_amount)}
                        </p>
                    </div>
                    <div className="rounded-xl border bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40">
                        <p className="text-xs text-amber-800 dark:text-amber-300">
                            {t('lab.balance_due')}
                        </p>
                        <p className="mt-1 text-xl font-bold text-amber-900 dark:text-amber-100">
                            {formatMoney(order.balance_due)}
                        </p>
                    </div>
                </div>

                {/* Payment history */}
                {order.payments.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">
                        {t('lab.no_payments_found')}
                    </p>
                ) : (
                    <div className="overflow-x-auto rounded-xl border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="text-start">
                                        {t('lab.payment_date')}
                                    </TableHead>
                                    <TableHead className="text-start">
                                        {t('lab.amount')}
                                    </TableHead>
                                    <TableHead className="text-start">
                                        {t('lab.method')}
                                    </TableHead>
                                    <TableHead className="text-start">
                                        {t('lab.recorded_by')}
                                    </TableHead>
                                    <TableHead className="text-start">
                                        {t('common.actions')}
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {order.payments.map((payment) => (
                                    <TableRow key={payment.id}>
                                        <TableCell>
                                            {formatShamsiDate(payment.payment_date)}
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            {formatMoney(payment.amount)}
                                        </TableCell>
                                        <TableCell>
                                            {payment.payment_method || '—'}
                                        </TableCell>
                                        <TableCell>
                                            {payment.created_by_name || '—'}
                                        </TableCell>
                                        <TableCell>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => openInvoice(payment.id)}
                                            >
                                                <ReceiptText className="size-4 me-2" />
                                                {t('lab.invoice')}
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </CardContent>

            {/* Record payment dialog */}
            <Dialog open={dialogOpen} onOpenChange={(open) => !open && closeDialog()}>
                <DialogContent className="sm:max-w-[440px]">
                    <DialogHeader>
                        <DialogTitle>{t('lab.record_payment')}</DialogTitle>
                        <DialogDescription>
                            {t('lab.remaining_balance')}:{' '}
                            <span className="font-semibold text-amber-600 dark:text-amber-400">
                                {formatMoney(order.balance_due)}
                            </span>
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="mt-2 space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="lab-payment-amount" className="font-medium">
                                {t('lab.amount')}
                            </Label>
                            <Input
                                id="lab-payment-amount"
                                inputMode="decimal"
                                dir="ltr"
                                className="h-10 text-left"
                                placeholder="0"
                                value={data.amount}
                                onChange={(e) =>
                                    setData('amount', toEnglishDigits(e.target.value))
                                }
                                autoFocus
                                required
                            />
                            {exceedsBalance && (
                                <p className="text-xs text-red-500">
                                    {t('lab.payment_exceeds_balance', {
                                        balance: order.balance_due.toLocaleString(),
                                    })}
                                </p>
                            )}
                            {errors.amount && (
                                <p className="text-xs text-red-500">{errors.amount}</p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="lab-payment-notes" className="font-medium">
                                {t('lab.notes')}
                            </Label>
                            <Textarea
                                id="lab-payment-notes"
                                rows={3}
                                value={data.notes}
                                onChange={(e) => setData('notes', e.target.value)}
                                placeholder={t('lab.notes')}
                            />
                            {errors.notes && (
                                <p className="text-xs text-red-500">{errors.notes}</p>
                            )}
                        </div>

                        <DialogFooter className="gap-2 pt-2">
                            <Button type="button" variant="outline" onClick={closeDialog}>
                                {t('common.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                className="bg-emerald-600 text-white hover:bg-emerald-700"
                                disabled={processing || !amountValid || exceedsBalance}
                            >
                                {t('common.save')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </Card>
    );
}
