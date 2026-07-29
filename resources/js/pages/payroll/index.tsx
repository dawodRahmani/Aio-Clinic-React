import { Head, router, usePage } from '@inertiajs/react';
import {
    FileText,
    Pencil,
    Printer,
    Search,
    Sparkles,
    Trash2,
    Wallet,
    CheckCircle2,
    RotateCcw,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ShamsiMonthInput } from '@/components/ui/shamsi-month-input';
import { useDebounce } from '@/hooks/use-debounce';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { PayrollEditDialog } from '@/modules/payroll/components/payroll-edit-dialog';
import { PayrollPayDialog } from '@/modules/payroll/components/payroll-pay-dialog';
import { PayrollSummaryCards } from '@/modules/payroll/components/payroll-summary-cards';
import type {
    PayrollRow,
    PayrollSummary,
    PayrollStatus,
} from '@/modules/payroll/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    rows: PayrollRow[];
    selectedMonth: string;
    months: string[];
    summary: PayrollSummary;
}

function formatPrice(amount: number): string {
    return `${amount.toLocaleString()} ؋`;
}

const statusStyles: Record<PayrollStatus, string> = {
    pending:
        'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300',
    partial:
        'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-200',
    paid: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-200',
};

export default function PayrollPage() {
    const { t } = useTranslation();
    const { rows, selectedMonth, summary } = usePage<Props>().props;

    const [month, setMonth] = useState(selectedMonth);
    const [payRow, setPayRow] = useState<PayrollRow | null>(null);
    const [editRow, setEditRow] = useState<PayrollRow | null>(null);
    const [search, setSearch] = useState('');
    const debouncedSearch = useDebounce(search, 300);

    const filteredRows = useMemo(() => {
        const q = debouncedSearch.trim().toLowerCase();

        if (!q) {
            return rows;
        }

        return rows.filter((r) => r.employee_name.toLowerCase().includes(q));
    }, [rows, debouncedSearch]);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('sidebar.payroll'), href: '/payroll' },
    ];

    const handleMonthChange = (newMonth: string) => {
        setMonth(newMonth);
        router.get(
            '/payroll',
            { month: newMonth },
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleGenerate = () => {
        if (!confirm(t('payroll.generateConfirm'))) {
            return;
        }

        router.post('/payroll/generate', { month }, { preserveScroll: true });
    };

    const handleDelete = (rowId: number) => {
        if (!confirm(t('payroll.deleteConfirm'))) {
            return;
        }

        router.delete(`/payroll/${rowId}`, { preserveScroll: true });
    };

    const handleResetPayment = (rowId: number) => {
        if (!confirm(t('payroll.resetConfirm'))) {
            return;
        }

        router.patch(`/payroll/${rowId}/reset`, {}, { preserveScroll: true });
    };

    const handlePayslip = (rowId: number) => {
        window.open(`/payroll/${rowId}/payslip`, '_blank');
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('sidebar.payroll')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
                            <Wallet className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">
                                {t('payroll.title')}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {t('payroll.subtitle')}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">
                                {t('payroll.month')}:
                            </span>
                            <ShamsiMonthInput
                                value={month}
                                onChange={handleMonthChange}
                                className="w-40"
                            />
                        </div>

                        {rows.length > 0 && (
                            <Button
                                variant="outline"
                                onClick={() =>
                                    window.open(
                                        `/payroll/roster?month=${month}`,
                                        '_blank',
                                    )
                                }
                            >
                                <Printer className="me-2 size-4" />
                                {t('payroll.printRoster')}
                            </Button>
                        )}

                        <Button
                            onClick={handleGenerate}
                            className="bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                            <Sparkles className="me-2 size-4" />
                            {t('payroll.generate')}
                        </Button>
                    </div>
                </div>

                <PayrollSummaryCards summary={summary} />

                {/* Rows */}
                {rows.length === 0 ? (
                    <Card className="p-12 text-center">
                        <Wallet className="mx-auto mb-3 size-12 text-muted-foreground/50" />
                        <h3 className="mb-1 font-semibold">
                            {t('payroll.emptyTitle')}
                        </h3>
                        <p className="mb-4 text-sm text-muted-foreground">
                            {t('payroll.emptyDesc')}
                        </p>
                        <Button
                            onClick={handleGenerate}
                            className="bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                            <Sparkles className="me-2 size-4" />
                            {t('payroll.generate')}
                        </Button>
                    </Card>
                ) : (
                    <>
                        <div className="relative max-w-sm">
                            <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                className="h-10 bg-card ps-9"
                                placeholder={t('payroll.searchEmployee')}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        {filteredRows.length === 0 ? (
                            <Card className="p-10 text-center text-sm text-muted-foreground">
                                {t('payroll.noSearchResults')}
                            </Card>
                        ) : (
                            <div className="overflow-hidden rounded-xl border bg-card">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead className="border-b bg-muted/50">
                                            <tr>
                                                <th className="p-3 text-start font-medium">
                                                    {t('payroll.employee')}
                                                </th>
                                                <th className="p-3 text-end font-medium">
                                                    {t('payroll.baseAmount')}
                                                </th>
                                                <th className="p-3 text-end font-medium text-emerald-700 dark:text-emerald-400">
                                                    + {t('payroll.bonuses')}
                                                </th>
                                                <th className="p-3 text-end font-medium text-rose-700 dark:text-rose-400">
                                                    − {t('payroll.deductions')}
                                                </th>
                                                <th className="p-3 text-end font-medium text-amber-700 dark:text-amber-400">
                                                    − {t('payroll.advances')}
                                                </th>
                                                <th className="p-3 text-end font-medium text-blue-700 dark:text-blue-400">
                                                    − {t('leaves.title')}
                                                </th>
                                                <th className="p-3 text-end font-medium text-purple-700 dark:text-purple-400">
                                                    −{' '}
                                                    {t(
                                                        'payroll.absenceDeductions',
                                                    )}
                                                </th>
                                                <th className="p-3 text-end font-medium">
                                                    {t('payroll.netPayable')}
                                                </th>
                                                <th className="p-3 text-end font-medium">
                                                    {t('payroll.paidAmount')}
                                                </th>
                                                <th className="p-3 text-center font-medium">
                                                    {t('payroll.status')}
                                                </th>
                                                <th className="w-32 p-3 text-center font-medium">
                                                    {t('common.actions')}
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredRows.map((r) => (
                                                <tr
                                                    key={r.id}
                                                    className="border-b transition-colors last:border-0 hover:bg-muted/30"
                                                >
                                                    <td className="p-3">
                                                        <div className="font-medium">
                                                            {r.employee_name}
                                                        </div>
                                                        <div className="text-xs text-muted-foreground">
                                                            {r.employee_role}
                                                        </div>
                                                    </td>
                                                    <td className="p-3 text-end tabular-nums">
                                                        {formatPrice(
                                                            r.base_amount,
                                                        )}
                                                    </td>
                                                    <td className="p-3 text-end text-emerald-700 tabular-nums dark:text-emerald-400">
                                                        {r.bonuses > 0
                                                            ? formatPrice(
                                                                  r.bonuses,
                                                              )
                                                            : '—'}
                                                    </td>
                                                    <td className="p-3 text-end text-rose-700 tabular-nums dark:text-rose-400">
                                                        {r.deductions > 0
                                                            ? formatPrice(
                                                                  r.deductions,
                                                              )
                                                            : '—'}
                                                    </td>
                                                    <td className="p-3 text-end text-amber-700 tabular-nums dark:text-amber-400">
                                                        {r.advance_deductions >
                                                        0
                                                            ? formatPrice(
                                                                  r.advance_deductions,
                                                              )
                                                            : '—'}
                                                    </td>
                                                    <td className="p-3 text-end text-blue-700 tabular-nums dark:text-blue-400">
                                                        {r.leave_deductions > 0
                                                            ? formatPrice(
                                                                  r.leave_deductions,
                                                              )
                                                            : '—'}
                                                    </td>
                                                    <td className="p-3 text-end text-purple-700 tabular-nums dark:text-purple-400">
                                                        {r.absence_deductions >
                                                        0
                                                            ? formatPrice(
                                                                  r.absence_deductions,
                                                              )
                                                            : '—'}
                                                    </td>
                                                    <td className="p-3 text-end font-bold tabular-nums">
                                                        {formatPrice(r.amount)}
                                                    </td>
                                                    <td className="p-3 text-end tabular-nums">
                                                        {r.paid_amount > 0
                                                            ? formatPrice(
                                                                  r.paid_amount,
                                                              )
                                                            : '—'}
                                                    </td>
                                                    <td className="p-3 text-center">
                                                        <Badge
                                                            className={cn(
                                                                'border',
                                                                statusStyles[
                                                                    r.status
                                                                ],
                                                            )}
                                                        >
                                                            {t(
                                                                `payroll.status_${r.status}`,
                                                            )}
                                                        </Badge>
                                                    </td>
                                                    <td className="p-3">
                                                        <div className="flex items-center justify-center gap-1">
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="size-8 p-0"
                                                                onClick={() =>
                                                                    setEditRow(
                                                                        r,
                                                                    )
                                                                }
                                                                title={t(
                                                                    'common.edit',
                                                                )}
                                                            >
                                                                <Pencil className="size-4" />
                                                            </Button>
                                                            {/* Pay — always visible so a wrong amount can be corrected */}
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="size-8 p-0 text-emerald-600 hover:text-emerald-700"
                                                                onClick={() =>
                                                                    setPayRow(r)
                                                                }
                                                                title={
                                                                    r.status ===
                                                                    'paid'
                                                                        ? t(
                                                                              'payroll.correctPayment',
                                                                          )
                                                                        : t(
                                                                              'payroll.pay',
                                                                          )
                                                                }
                                                            >
                                                                <CheckCircle2 className="size-4" />
                                                            </Button>
                                                            {/* Reset — only for paid / partial rows */}
                                                            {(r.status ===
                                                                'paid' ||
                                                                r.status ===
                                                                    'partial') && (
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    className="size-8 p-0 text-amber-600 hover:text-amber-700"
                                                                    onClick={() =>
                                                                        handleResetPayment(
                                                                            r.id,
                                                                        )
                                                                    }
                                                                    title={t(
                                                                        'payroll.resetPayment',
                                                                    )}
                                                                >
                                                                    <RotateCcw className="size-4" />
                                                                </Button>
                                                            )}
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="size-8 p-0"
                                                                onClick={() =>
                                                                    handlePayslip(
                                                                        r.id,
                                                                    )
                                                                }
                                                                title={t(
                                                                    'payroll.payslip',
                                                                )}
                                                            >
                                                                <FileText className="size-4" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="size-8 p-0 text-destructive hover:text-destructive"
                                                                onClick={() =>
                                                                    handleDelete(
                                                                        r.id,
                                                                    )
                                                                }
                                                                title={t(
                                                                    'common.delete',
                                                                )}
                                                            >
                                                                <Trash2 className="size-4" />
                                                            </Button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            <PayrollPayDialog
                open={!!payRow}
                onClose={() => setPayRow(null)}
                row={payRow}
            />

            <PayrollEditDialog
                open={!!editRow}
                onClose={() => setEditRow(null)}
                row={editRow}
            />
        </AppLayout>
    );
}
