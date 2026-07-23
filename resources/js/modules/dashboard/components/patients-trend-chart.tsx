import { TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import type { PatientsTrendData } from '../types';

const LINE_COLOR = '#2a78d6';

interface Props {
    data: PatientsTrendData;
}

/** New-patients 6-month trend area chart (DCMIS dashboard parity). */
export function PatientsTrendChart({ data }: Props) {
    const { t } = useTranslation();

    const seriesName = t('dashboard.patients');
    const chartData = data.labels.map((label, i) => ({
        label,
        [seriesName]: data.data[i] ?? 0,
    }));

    const hasData = chartData.length > 0 && data.data.some((v) => v > 0);

    return (
        <div className="rounded-xl border bg-card p-6 shadow-sm">
            <div className="mb-4 flex items-start justify-between gap-2">
                <h3 className="text-base font-semibold">
                    {t('dashboard.newPatientsTrend')}
                </h3>
                <div className="shrink-0 rounded-lg bg-purple-100 p-2 dark:bg-purple-900/40">
                    <TrendingUp className="size-4 text-purple-600 dark:text-purple-400" />
                </div>
            </div>

            <div className="h-64 w-full">
                {hasData ? (
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                            data={chartData}
                            margin={{ top: 5, right: 16, left: 8, bottom: 5 }}
                        >
                            <defs>
                                <linearGradient
                                    id="patientsTrendFill"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop
                                        offset="0%"
                                        stopColor={LINE_COLOR}
                                        stopOpacity={0.35}
                                    />
                                    <stop
                                        offset="100%"
                                        stopColor={LINE_COLOR}
                                        stopOpacity={0.02}
                                    />
                                </linearGradient>
                            </defs>
                            <CartesianGrid
                                strokeDasharray="3 3"
                                className="stroke-muted"
                            />
                            <XAxis
                                dataKey="label"
                                tick={{ fill: 'currentColor', fontSize: 11 }}
                            />
                            <YAxis
                                allowDecimals={false}
                                tick={{ fill: 'currentColor', fontSize: 11 }}
                            />
                            <Tooltip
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
                            <Area
                                type="monotone"
                                dataKey={seriesName}
                                stroke={LINE_COLOR}
                                strokeWidth={2}
                                fill="url(#patientsTrendFill)"
                                dot={{ r: 3 }}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="flex h-full items-center justify-center">
                        <p className="text-sm text-muted-foreground">
                            {t('dashboard.noPatientData')}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
