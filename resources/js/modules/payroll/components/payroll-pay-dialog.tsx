import { router } from '@inertiajs/react';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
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
import { ShamsiDateInput } from '@/components/ui/shamsi-date-input';
import type { PayrollRow } from '../types';

interface Props {
    open: boolean;
    onClose: () => void;
    row: PayrollRow | null;
}

function formatPrice(amount: number): string {
    return `${amount.toLocaleString()} ؋`;
}

export function PayrollPayDialog({ open, onClose, row }: Props) {
    const { t } = useTranslation();
    const [paidAmount, setPaidAmount] = useState<number | ''>('');
    const [paymentDate, setPaymentDate] = useState<string>('');

    useEffect(() => {
        if (open && row) {
            setPaidAmount(row.amount);
            setPaymentDate(new Date().toISOString().slice(0, 10));
        }
    }, [open, row]);

    if (!row) {
        return null;
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.patch(
            `/payroll/${row.id}/pay`,
            {
                paid_amount: paidAmount === '' ? 0 : Number(paidAmount),
                payment_date: paymentDate,
            },
            {
                onSuccess: () => onClose(),
            },
        );
    };

    const remaining = row.amount - (Number(paidAmount) || 0);

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{t('payroll.payDialogTitle')}</DialogTitle>
                    <DialogDescription>
                        {row.employee_name} · {row.month}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1 rounded-lg border bg-muted/30 p-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">
                                {t('payroll.netAmount')}
                            </span>
                            <span className="font-bold">
                                {formatPrice(row.amount)}
                            </span>
                        </div>
                        {row.advance_deductions > 0 && (
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    {t('payroll.advanceDeductions')}
                                </span>
                                <span className="text-amber-700">
                                    −{formatPrice(row.advance_deductions)}
                                </span>
                            </div>
                        )}
                    </div>

                    {row.amount === 0 && (
                        <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
                            {t('payroll.fullyCoveredByAdvance')}
                        </p>
                    )}

                    <div className="space-y-1.5">
                        <Label>{t('payroll.paidAmount')} *</Label>
                        <Input
                            type="number"
                            value={paidAmount}
                            onChange={(e) =>
                                setPaidAmount(
                                    e.target.value
                                        ? Number(e.target.value)
                                        : '',
                                )
                            }
                            min={0}
                            max={row.amount}
                            dir="ltr"
                            required
                        />
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <button
                                type="button"
                                className="text-emerald-600 hover:underline"
                                onClick={() => setPaidAmount(row.amount)}
                            >
                                {t('payroll.payFullAmount')}
                            </button>
                            {remaining > 0 &&
                                paidAmount !== '' &&
                                paidAmount > 0 && (
                                    <span>
                                        {t('payroll.remaining')}:{' '}
                                        {formatPrice(remaining)}
                                    </span>
                                )}
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label>{t('payroll.paymentDate')} *</Label>
                        <ShamsiDateInput
                            value={paymentDate}
                            onChange={setPaymentDate}
                            className="w-full"
                        />
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            type="submit"
                            className="bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                            {t('payroll.confirmPay')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
