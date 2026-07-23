import {
    CheckCircle2,
    CircleAlert,
    FlaskConical,
    TrendingDown,
    Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ReportSummary } from '../types';

interface Props {
    summary: ReportSummary;
}

/** Four totals for the period: patient income, lab income, expenses, net. */
export function ReportKpiCards({ summary }: Props) {
    const { t } = useTranslation();
    const currency = t('common.currency');
    const fmt = (v: number) => `${Math.round(v).toLocaleString()} ${currency}`;

    const surplus = summary.net_balance >= 0;

    const kpis = [
        {
            key: 'patient_income',
            label: t('report.patient_income'),
            value: fmt(summary.patient_income),
            sub: t('report.tx_count', { n: summary.patient_tx_count }),
            icon: Users,
            ring: 'ring-blue-200 dark:ring-blue-800',
            bg: 'bg-blue-50 dark:bg-blue-900/30',
            text: 'text-blue-600 dark:text-blue-400',
        },
        {
            key: 'lab_income',
            label: t('report.lab_income'),
            value: fmt(summary.lab_income),
            sub: t('report.tx_count', { n: summary.lab_tx_count }),
            icon: FlaskConical,
            ring: 'ring-purple-200 dark:ring-purple-800',
            bg: 'bg-purple-50 dark:bg-purple-900/30',
            text: 'text-purple-600 dark:text-purple-400',
        },
        {
            key: 'total_expenses',
            label: t('report.total_expenses'),
            value: fmt(summary.total_expenses),
            sub: t('report.expense_count', { n: summary.expense_count }),
            icon: TrendingDown,
            ring: 'ring-red-200 dark:ring-red-800',
            bg: 'bg-red-50 dark:bg-red-900/30',
            text: 'text-red-600 dark:text-red-400',
        },
        {
            key: 'net_balance',
            label: t('report.net_balance'),
            value: fmt(summary.net_balance),
            sub: surplus ? t('report.surplus') : t('report.deficit'),
            icon: surplus ? CheckCircle2 : CircleAlert,
            ring: surplus
                ? 'ring-teal-200 dark:ring-teal-800'
                : 'ring-orange-200 dark:ring-orange-800',
            bg: surplus
                ? 'bg-teal-50 dark:bg-teal-900/30'
                : 'bg-orange-50 dark:bg-orange-900/30',
            text: surplus
                ? 'text-teal-600 dark:text-teal-400'
                : 'text-orange-600 dark:text-orange-400',
        },
    ];

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpis.map((kpi) => (
                <div
                    key={kpi.key}
                    className={`rounded-xl bg-card p-5 shadow-sm ring-1 ${kpi.ring}`}
                >
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                {kpi.label}
                            </p>
                            <p className="mt-1 truncate text-xl font-bold">
                                {kpi.value}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {kpi.sub}
                            </p>
                        </div>
                        <div
                            className={`shrink-0 rounded-lg p-2.5 ${kpi.bg} ${kpi.text}`}
                        >
                            <kpi.icon className="size-5" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}
