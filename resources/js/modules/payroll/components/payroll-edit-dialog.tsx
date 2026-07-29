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
import { Textarea } from '@/components/ui/textarea';
import type { PayrollRow } from '../types';

interface Props {
    open: boolean;
    onClose: () => void;
    row: PayrollRow | null;
}

function formatPrice(amount: number): string {
    return `${amount.toLocaleString()} ؋`;
}

export function PayrollEditDialog({ open, onClose, row }: Props) {
    const { t } = useTranslation();
    const [form, setForm] = useState({
        base_amount: 0,
        bonuses: 0,
        deductions: 0,
        advance_deductions: 0,
        notes: '',
    });

    useEffect(() => {
        if (open && row) {
            setForm({
                base_amount: row.base_amount,
                bonuses: row.bonuses,
                deductions: row.deductions,
                advance_deductions: row.advance_deductions,
                notes: row.notes || '',
            });
        }
    }, [open, row]);

    if (!row) {
        return null;
    }

    // Leave/absence deductions are auto-computed server-side and not editable
    // here, but they must be part of the preview so it matches the saved net.
    const net = Math.max(
        0,
        form.base_amount +
            form.bonuses -
            form.deductions -
            form.advance_deductions -
            (row.leave_deductions ?? 0) -
            (row.absence_deductions ?? 0),
    );

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.patch(`/payroll/${row.id}`, form, {
            onSuccess: () => onClose(),
        });
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{t('payroll.editRow')}</DialogTitle>
                    <DialogDescription>
                        {row.employee_name} · {row.month}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label>{t('payroll.baseAmount')}</Label>
                            <Input
                                type="number"
                                value={form.base_amount}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        base_amount:
                                            Number(e.target.value) || 0,
                                    })
                                }
                                dir="ltr"
                                min={0}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>{t('payroll.bonuses')}</Label>
                            <Input
                                type="number"
                                value={form.bonuses}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        bonuses: Number(e.target.value) || 0,
                                    })
                                }
                                dir="ltr"
                                min={0}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>{t('payroll.deductions')}</Label>
                            <Input
                                type="number"
                                value={form.deductions}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        deductions: Number(e.target.value) || 0,
                                    })
                                }
                                dir="ltr"
                                min={0}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>{t('payroll.advanceDeductions')}</Label>
                            <Input
                                type="number"
                                value={form.advance_deductions}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        advance_deductions:
                                            Number(e.target.value) || 0,
                                    })
                                }
                                dir="ltr"
                                min={0}
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label>{t('payroll.notes')}</Label>
                        <Textarea
                            value={form.notes}
                            onChange={(e) =>
                                setForm({ ...form, notes: e.target.value })
                            }
                            rows={2}
                        />
                    </div>

                    <div className="rounded-lg border bg-emerald-50 p-3 dark:bg-emerald-950/30">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">
                                {t('payroll.netPayable')}
                            </span>
                            <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                                {formatPrice(net)}
                            </span>
                        </div>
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
                            {t('common.save')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
