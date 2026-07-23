import { ChartColumn } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
} from 'recharts';
import type { ExpenseChartData } from '../types';

/**
 * Categorical palette — fixed slot order, CVD-validated (worst adjacent
 * ΔE 24.2, all six checks pass; sub-3:1 slots relieved by the visible
 * legend labels + tooltip values).
 */
const SLICE_COLORS = [
    '#2a78d6', // blue
    '#1baf7a', // aqua
    '#eda100', // yellow
    '#008300', // green
    '#4a3aa7', // violet
    '#e34948', // red
    '#e87ba4', // magenta
    '#eb6834', // orange
];

const MAX_SLICES = SLICE_COLORS.length;

interface Props {
    data: ExpenseChartData;
}

/** Expenses-this-month donut (DCMIS dashboard parity). */
export function ExpenseDonut({ data }: Props) {
    const { t } = useTranslation();
    const currency = t('common.currency');
    const money = (v: number) =>
        `${Math.round(v).toLocaleString()} ${currency}`;

    // Pair labels with values; fold anything past the 8th slot into "Other"
    // (a 9th hue is never generated).
    const rows = data.labels
        .map((label, i) => ({ name: label, value: data.series[i] ?? 0 }))
        .filter((r) => r.value > 0)
        .sort((a, b) => b.value - a.value);

    const chartData =
        rows.length > MAX_SLICES
            ? [
                  ...rows.slice(0, MAX_SLICES - 1),
                  {
                      name: t('dashboard.other'),
                      value: rows
                          .slice(MAX_SLICES - 1)
                          .reduce((sum, r) => sum + r.value, 0),
                  },
              ]
            : rows;

    const hasData = chartData.length > 0;

    return (
        <div className="rounded-xl border bg-card p-6 shadow-sm">
            <div className="mb-4 flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <h3 className="text-base font-semibold">
                        {t('dashboard.expensesThisMonth')}
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                        {t('dashboard.includesPendingApproved')}
                    </p>
                </div>
                <div className="shrink-0 rounded-lg bg-blue-100 p-2 dark:bg-blue-900/40">
                    <ChartColumn className="size-4 text-blue-600 dark:text-blue-400" />
                </div>
            </div>

            <div className="h-64 w-full">
                {hasData ? (
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={chartData}
                                dataKey="value"
                                nameKey="name"
                                innerRadius="55%"
                                outerRadius="80%"
                                paddingAngle={2}
                                stroke="none"
                            >
                                {chartData.map((entry, index) => (
                                    <Cell
                                        key={entry.name}
                                        fill={SLICE_COLORS[index]}
                                    />
                                ))}
                            </Pie>
                            <Tooltip
                                formatter={(value) => money(Number(value))}
                                contentStyle={{
                                    backgroundColor: 'hsl(var(--background))',
                                    border: '1px solid hsl(var(--border))',
                                    borderRadius: '8px',
                                    direction: 'rtl',
                                }}
                                labelStyle={{
                                    color: 'hsl(var(--foreground))',
                                }}
                            />
                            <Legend
                                verticalAlign="bottom"
                                iconType="circle"
                                iconSize={8}
                                formatter={(value) => (
                                    <span className="text-xs text-foreground">
                                        {value}
                                    </span>
                                )}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="flex h-full items-center justify-center">
                        <p className="text-sm text-muted-foreground">
                            {t('dashboard.noExpenseData')}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
