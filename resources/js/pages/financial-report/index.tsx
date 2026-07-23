import { Head, router, usePage } from '@inertiajs/react';
import {
    Banknote,
    ChartColumnBig,
    FlaskConical,
    Printer,
    TrendingDown,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { ShamsiDateInput } from '@/components/ui/shamsi-date-input';
import AppLayout from '@/layouts/app-layout';
import { formatShamsiDate } from '@/lib/date';
import { ReportKpiCards } from '@/modules/finance-report/components/report-kpi-cards';
import type { TxColumn } from '@/modules/finance-report/components/transactions-table';
import { TransactionsTable } from '@/modules/finance-report/components/transactions-table';
import type {
    ExpenseRow,
    FinancialReportPageProps,
    LabPaymentRow,
    PatientPaymentRow,
    ReportPreset,
} from '@/modules/finance-report/types';
import type { BreadcrumbItem } from '@/types';

const PRESETS: { key: ReportPreset; label: string }[] = [
    { key: 'today', label: 'report.today' },
    { key: 'week', label: 'report.this_week' },
    { key: 'month', label: 'report.this_month' },
    { key: 'last_month', label: 'report.last_month' },
    { key: 'year', label: 'report.this_year' },
    { key: 'custom', label: 'report.custom' },
];

export default function FinancialReportIndex() {
    const { t } = useTranslation();
    const { filters, summary, patientPayments, labPayments, expenses } =
        usePage<FinancialReportPageProps>().props;

    const currency = t('common.currency');
    const money = (v: number) =>
        `${Math.round(v).toLocaleString()} ${currency}`;
    const sum = (rows: { amount: number }[]) =>
        rows.reduce((acc, r) => acc + r.amount, 0);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('report.title'), href: '/financial-report' },
    ];

    function navigate(preset: string, from?: string, to?: string) {
        const params: Record<string, string> = { preset };

        if (preset === 'custom') {
            if (from) {
                params.from = from;
            }

            if (to) {
                params.to = to;
            }
        }

        router.get('/financial-report', params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }

    const dateColumn = {
        key: 'date',
        header: t('report.date'),
        render: (r: { date: string | null }) => (
            <span className="whitespace-nowrap text-muted-foreground">
                {formatShamsiDate(r.date)}
            </span>
        ),
    };

    const patientColumns: TxColumn<PatientPaymentRow>[] = [
        dateColumn,
        {
            key: 'patient',
            header: t('report.col_patient'),
            render: (r) => (
                <span className="block max-w-[160px] truncate">
                    {r.patient}
                </span>
            ),
        },
        {
            key: 'ref',
            header: t('report.col_ref'),
            render: (r) => (
                <span className="text-xs text-muted-foreground">{r.ref}</span>
            ),
        },
        {
            key: 'amount',
            header: t('report.col_amount'),
            align: 'end',
            render: (r) => (
                <span className="font-semibold whitespace-nowrap text-emerald-600 dark:text-emerald-400">
                    {money(r.amount)}
                </span>
            ),
        },
    ];

    const labColumns: TxColumn<LabPaymentRow>[] = [
        dateColumn,
        {
            key: 'lab',
            header: t('report.col_lab'),
            render: (r) => (
                <span className="block max-w-[140px] truncate">{r.lab}</span>
            ),
        },
        {
            key: 'patient',
            header: t('report.col_patient'),
            render: (r) => (
                <span className="block max-w-[140px] truncate">
                    {r.patient}
                </span>
            ),
        },
        {
            key: 'method',
            header: t('report.col_method'),
            render: (r) => (
                <span className="text-muted-foreground capitalize">
                    {r.method}
                </span>
            ),
        },
        {
            key: 'amount',
            header: t('report.col_amount'),
            align: 'end',
            render: (r) => (
                <span className="font-semibold whitespace-nowrap text-purple-600 dark:text-purple-400">
                    {money(r.amount)}
                </span>
            ),
        },
    ];

    const expenseColumns: TxColumn<ExpenseRow>[] = [
        dateColumn,
        {
            key: 'title',
            header: t('report.col_title'),
            render: (r) => r.title,
        },
        {
            key: 'type',
            header: t('report.col_type'),
            render: (r) => (
                <span className="inline-flex rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground capitalize">
                    {r.type}
                </span>
            ),
        },
        {
            key: 'method',
            header: t('report.col_method'),
            render: (r) => (
                <span className="text-muted-foreground capitalize">
                    {r.method}
                </span>
            ),
        },
        {
            key: 'amount',
            header: t('report.col_amount'),
            align: 'end',
            render: (r) => (
                <span className="font-semibold whitespace-nowrap text-red-600 dark:text-red-400">
                    {money(r.amount)}
                </span>
            ),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('report.title')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md">
                            <ChartColumnBig className="size-5" />
                        </div>
                        <h1 className="text-xl font-bold">
                            {t('report.title')}
                        </h1>
                    </div>

                    <Button
                        onClick={() => window.print()}
                        className="bg-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-700 print:hidden"
                    >
                        <Printer className="me-2 size-4" />
                        {t('report.print')}
                    </Button>
                </div>

                {/* Date filter */}
                <div className="rounded-xl border bg-card p-4 shadow-sm print:hidden">
                    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                        <div className="flex flex-wrap gap-2">
                            {PRESETS.map((p) => (
                                <Button
                                    key={p.key}
                                    size="sm"
                                    variant={
                                        filters.preset === p.key
                                            ? 'default'
                                            : 'outline'
                                    }
                                    onClick={() =>
                                        navigate(
                                            p.key,
                                            filters.from,
                                            filters.to,
                                        )
                                    }
                                >
                                    {t(p.label)}
                                </Button>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-end gap-3">
                            <div className="flex flex-col gap-1">
                                <span className="text-xs text-muted-foreground">
                                    {t('report.from')}
                                </span>
                                <ShamsiDateInput
                                    value={filters.from}
                                    onChange={(v) =>
                                        navigate('custom', v, filters.to)
                                    }
                                    className="w-40"
                                />
                            </div>
                            <div className="flex flex-col gap-1">
                                <span className="text-xs text-muted-foreground">
                                    {t('report.to')}
                                </span>
                                <ShamsiDateInput
                                    value={filters.to}
                                    onChange={(v) =>
                                        navigate('custom', filters.from, v)
                                    }
                                    className="w-40"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="mt-3 text-xs text-muted-foreground">
                        {t('report.period')}:{' '}
                        <span className="font-medium text-foreground">
                            {formatShamsiDate(filters.from)}
                        </span>{' '}
                        —{' '}
                        <span className="font-medium text-foreground">
                            {formatShamsiDate(filters.to)}
                        </span>
                    </div>
                </div>

                {/* Totals */}
                <ReportKpiCards summary={summary} />

                {/* 1 — Money from patients */}
                <TransactionsTable
                    title={t('report.patient_payments')}
                    icon={Banknote}
                    iconColor="text-blue-500"
                    columns={patientColumns}
                    rows={patientPayments}
                    total={money(sum(patientPayments))}
                />

                {/* 2 — Expenses */}
                <TransactionsTable
                    title={t('report.expenses')}
                    icon={TrendingDown}
                    iconColor="text-red-500"
                    columns={expenseColumns}
                    rows={expenses}
                    total={money(sum(expenses))}
                />

                {/* 3 — Lab payments */}
                <TransactionsTable
                    title={t('report.lab_payments')}
                    icon={FlaskConical}
                    iconColor="text-purple-500"
                    columns={labColumns}
                    rows={labPayments}
                    total={money(sum(labPayments))}
                />
            </div>
        </AppLayout>
    );
}
