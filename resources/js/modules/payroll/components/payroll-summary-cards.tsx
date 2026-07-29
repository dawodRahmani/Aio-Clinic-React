import { Users, Wallet, TrendingDown, CheckCircle2, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card';
import type { PayrollSummary } from '../types';

function formatPrice(amount: number): string {
    return `${amount.toLocaleString()} ؋`;
}

export function PayrollSummaryCards({ summary }: { summary: PayrollSummary }) {
    const { t } = useTranslation();

    const cards = [
        {
            label: t('payroll.totalNet'),
            value: formatPrice(summary.total_net),
            icon: Wallet,
            color: 'from-emerald-500 to-teal-600 text-white',
        },
        {
            label: t('payroll.totalPaid'),
            value: formatPrice(summary.total_paid),
            icon: CheckCircle2,
            color: 'from-sky-500 to-blue-600 text-white',
        },
        {
            label: t('payroll.totalAdvances'),
            value: formatPrice(summary.total_advances),
            icon: TrendingDown,
            color: 'from-amber-500 to-orange-600 text-white',
        },
        {
            label: t('payroll.pendingCount'),
            value: `${summary.pending_count} / ${summary.generated_count}`,
            icon: Clock,
            color: 'from-slate-500 to-slate-700 text-white',
        },
        {
            label: t('payroll.activeEmployees'),
            value: String(summary.active_employees),
            icon: Users,
            color: 'from-purple-500 to-pink-600 text-white',
        },
    ];

    return (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {cards.map((c) => {
                const Icon = c.icon;

                return (
                    <Card key={c.label}>
                        <CardContent className="flex items-center gap-3 p-4">
                            <div
                                className={`flex size-10 items-center justify-center rounded-lg bg-gradient-to-br shadow-sm ${c.color}`}
                            >
                                <Icon className="size-5" />
                            </div>
                            <div className="min-w-0">
                                <p className="truncate text-xs text-muted-foreground">
                                    {c.label}
                                </p>
                                <p className="truncate text-sm font-bold">
                                    {c.value}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                );
            })}
        </div>
    );
}
