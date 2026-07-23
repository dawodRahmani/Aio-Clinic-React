import { Banknote, CheckCircle2, Clock, FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ExpenseSummary } from '../types';

interface Props {
    summary: ExpenseSummary;
}

export function ExpenseSummaryTiles({ summary }: Props) {
    const { t } = useTranslation();
    const currency = t('common.currency');

    const fmt = (v: number) => `${v.toLocaleString()} ${currency}`;

    const tiles = [
        {
            key: 'total',
            label: t('expense.summary.total'),
            value: fmt(summary.total_amount),
            icon: Banknote,
            iconClass:
                'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400',
            valueClass: 'text-foreground',
        },
        {
            key: 'approved',
            label: t('expense.summary.approved'),
            value: fmt(summary.approved_amount),
            icon: CheckCircle2,
            iconClass:
                'bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400',
            valueClass: 'text-green-600 dark:text-green-400',
        },
        {
            key: 'pending',
            label: t('expense.summary.pending'),
            value: fmt(summary.pending_amount),
            icon: Clock,
            iconClass:
                'bg-yellow-50 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400',
            valueClass: 'text-yellow-600 dark:text-yellow-400',
        },
        {
            key: 'records',
            label: t('expense.summary.records'),
            value: summary.count.toLocaleString(),
            suffix:
                summary.pending_count > 0
                    ? `· ${summary.pending_count} ${t('expense.summary.pending')}`
                    : null,
            icon: FileText,
            iconClass: 'bg-muted text-muted-foreground',
            valueClass: 'text-foreground',
        },
    ];

    return (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {tiles.map((tile) => (
                <div
                    key={tile.key}
                    className="relative overflow-hidden rounded-2xl border bg-card p-4 shadow-sm"
                >
                    <div className="mb-2 flex items-center gap-2 text-muted-foreground">
                        <span
                            className={`flex size-8 items-center justify-center rounded-lg ${tile.iconClass}`}
                        >
                            <tile.icon className="size-4" />
                        </span>
                        <span className="text-xs font-medium">
                            {tile.label}
                        </span>
                    </div>
                    <p
                        className={`text-lg font-bold sm:text-xl ${tile.valueClass}`}
                    >
                        {tile.value}{' '}
                        {tile.suffix && (
                            <span className="text-xs font-medium text-yellow-600 dark:text-yellow-400">
                                {tile.suffix}
                            </span>
                        )}
                    </p>
                </div>
            ))}
        </div>
    );
}
