import { router } from '@inertiajs/react';
import { Plus, Trash2, Wallet } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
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
import { ShamsiDateInput } from '@/components/ui/shamsi-date-input';
import { Textarea } from '@/components/ui/textarea';
import { formatShamsiDate } from '@/lib/date';
import { cn } from '@/lib/utils';
import type { EmployeeAdvance, AdvanceStatus } from '../types';

function todayLocalISO(): string {
    const d = new Date();

    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

interface Props {
    employeeId: number;
    advances: EmployeeAdvance[];
    outstandingTotal: number;
}

function formatPrice(amount: number): string {
    return `${amount.toLocaleString()} ؋`;
}

const statusStyles: Record<
    AdvanceStatus,
    { label: string; className: string }
> = {
    outstanding: {
        label: 'outstanding',
        className:
            'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200 border-amber-300',
    },
    deducted: {
        label: 'deducted',
        className:
            'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 border-emerald-300',
    },
    cancelled: {
        label: 'cancelled',
        className:
            'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border-slate-300',
    },
};

export function EmployeeAdvancesCard({
    employeeId,
    advances,
    outstandingTotal,
}: Props) {
    const { t } = useTranslation();
    const [dialogOpen, setDialogOpen] = useState(false);
    const [form, setForm] = useState({
        amount: '',
        advance_date: todayLocalISO(),
        reason: '',
        notes: '',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(
            `/employees/${employeeId}/advances`,
            {
                amount: form.amount ? Number(form.amount) : 0,
                advance_date: form.advance_date,
                reason: form.reason,
                notes: form.notes,
            },
            {
                onSuccess: () => {
                    setDialogOpen(false);
                    setForm({
                        amount: '',
                        advance_date: todayLocalISO(),
                        reason: '',
                        notes: '',
                    });
                },
            },
        );
    };

    const handleDelete = (advanceId: number) => {
        if (!confirm(t('advances.cancelConfirm'))) {
            return;
        }

        router.delete(`/employee-advances/${advanceId}`);
    };

    return (
        <>
            <Card>
                <CardHeader className="flex-row items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                            <Wallet className="size-4" />
                        </div>
                        <div>
                            <CardTitle className="text-base">
                                {t('advances.title')}
                            </CardTitle>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                {t('advances.outstanding')}:{' '}
                                <span className="font-bold text-amber-700 dark:text-amber-400">
                                    {formatPrice(outstandingTotal)}
                                </span>
                            </p>
                        </div>
                    </div>
                    <Button
                        size="sm"
                        onClick={() => setDialogOpen(true)}
                        className="bg-amber-600 text-white hover:bg-amber-700"
                    >
                        <Plus className="me-1 size-4" />
                        {t('advances.addAdvance')}
                    </Button>
                </CardHeader>
                <CardContent>
                    {advances.length === 0 ? (
                        <p className="py-6 text-center text-sm text-muted-foreground">
                            {t('advances.empty')}
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-muted-foreground">
                                        <th className="py-2 text-start font-medium">
                                            {t('advances.date')}
                                        </th>
                                        <th className="py-2 text-start font-medium">
                                            {t('advances.amount')}
                                        </th>
                                        <th className="py-2 text-start font-medium">
                                            {t('advances.remaining')}
                                        </th>
                                        <th className="py-2 text-start font-medium">
                                            {t('advances.reason')}
                                        </th>
                                        <th className="py-2 text-start font-medium">
                                            {t('advances.status')}
                                        </th>
                                        <th className="py-2 text-start font-medium">
                                            {t('advances.deductedInMonth')}
                                        </th>
                                        <th className="w-16 py-2 text-start font-medium"></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {advances.map((a) => (
                                        <tr
                                            key={a.id}
                                            className="border-b last:border-0"
                                        >
                                            <td className="py-2">
                                                {formatShamsiDate(
                                                    a.advance_date,
                                                )}
                                            </td>
                                            <td className="py-2 font-medium">
                                                {formatPrice(a.amount)}
                                            </td>
                                            <td className="py-2 tabular-nums">
                                                {a.status === 'cancelled' ? (
                                                    '—'
                                                ) : (a.remaining ?? a.amount) >
                                                  0 ? (
                                                    <span className="font-medium text-amber-700 dark:text-amber-400">
                                                        {formatPrice(
                                                            a.remaining ??
                                                                a.amount,
                                                        )}
                                                    </span>
                                                ) : (
                                                    <span className="text-emerald-700 dark:text-emerald-400">
                                                        {formatPrice(0)}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-2 text-muted-foreground">
                                                {a.reason || '—'}
                                            </td>
                                            <td className="py-2">
                                                <Badge
                                                    className={cn(
                                                        'border',
                                                        statusStyles[a.status]
                                                            .className,
                                                    )}
                                                >
                                                    {t(
                                                        `advances.status_${statusStyles[a.status].label}`,
                                                    )}
                                                </Badge>
                                            </td>
                                            <td
                                                className="py-2 text-muted-foreground"
                                                dir="ltr"
                                            >
                                                {a.deducted_in_month || '—'}
                                            </td>
                                            <td className="py-2">
                                                {a.status === 'outstanding' &&
                                                    (a.repaid_amount ?? 0) ===
                                                        0 && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() =>
                                                                handleDelete(
                                                                    a.id,
                                                                )
                                                            }
                                                            className="size-8 p-0 text-destructive hover:text-destructive"
                                                        >
                                                            <Trash2 className="size-4" />
                                                        </Button>
                                                    )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{t('advances.addAdvance')}</DialogTitle>
                        <DialogDescription>
                            {t('advances.addAdvanceDesc')}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label>{t('advances.amount')} *</Label>
                            <Input
                                type="number"
                                value={form.amount}
                                onChange={(e) =>
                                    setForm({ ...form, amount: e.target.value })
                                }
                                min={1}
                                required
                                dir="ltr"
                                placeholder="0"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>{t('advances.date')} *</Label>
                            <ShamsiDateInput
                                value={form.advance_date}
                                onChange={(val) =>
                                    setForm({ ...form, advance_date: val })
                                }
                                className="w-full"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>{t('advances.reason')}</Label>
                            <Input
                                value={form.reason}
                                onChange={(e) =>
                                    setForm({ ...form, reason: e.target.value })
                                }
                                placeholder={t('advances.reasonPlaceholder')}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>{t('advances.notes')}</Label>
                            <Textarea
                                value={form.notes}
                                onChange={(e) =>
                                    setForm({ ...form, notes: e.target.value })
                                }
                                rows={2}
                            />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setDialogOpen(false)}
                            >
                                {t('common.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                className="bg-amber-600 text-white hover:bg-amber-700"
                            >
                                {t('common.save')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}
