import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
    PERMANENT_LOWER,
    PERMANENT_UPPER,
    PRIMARY_LOWER,
    PRIMARY_UPPER,
} from '../constants';
import type { DentitionMarks } from '../types';

interface DentitionChartProps {
    value: DentitionMarks | null;
    onChange: (marks: DentitionMarks) => void;
    disabled?: boolean;
}

/**
 * Compact FDI dentition chart (page 2 of the case report). Click a tooth to
 * toggle a "marked" flag; a right-click / long-press-free simple model keeps it
 * fast for chairside use. Permanent and primary dentition on separate tabs.
 */
export function DentitionChart({
    value,
    onChange,
    disabled,
}: DentitionChartProps) {
    const { t } = useTranslation();
    const [dentition, setDentition] = useState<'permanent' | 'primary'>(
        'permanent',
    );

    const marks = value ?? {};

    const toggleTooth = (fdi: number) => {
        if (disabled) {
            return;
        }

        const key = String(fdi);
        const next = { ...marks };

        if (next[key]) {
            delete next[key];
        } else {
            next[key] = 'marked';
        }

        onChange(next);
    };

    const rows =
        dentition === 'permanent'
            ? [PERMANENT_UPPER, PERMANENT_LOWER]
            : [PRIMARY_UPPER, PRIMARY_LOWER];

    return (
        <div className="space-y-3 rounded-xl border border-border/50 bg-card p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
                <h5 className="text-sm font-semibold">
                    {t('ortho.dentition_chart')}
                </h5>
                <Tabs
                    value={dentition}
                    onValueChange={(v) =>
                        setDentition(v as 'permanent' | 'primary')
                    }
                >
                    <TabsList className="h-8">
                        <TabsTrigger value="permanent" className="text-xs">
                            {t('ortho.permanent')}
                        </TabsTrigger>
                        <TabsTrigger value="primary" className="text-xs">
                            {t('ortho.primary')}
                        </TabsTrigger>
                    </TabsList>
                </Tabs>
            </div>

            <div className="space-y-2">
                {rows.map((row, idx) => (
                    <div
                        key={idx}
                        className="flex flex-wrap justify-center gap-1"
                        dir="ltr"
                    >
                        {row.map((fdi) => {
                            const active = !!marks[String(fdi)];

                            return (
                                <button
                                    key={fdi}
                                    type="button"
                                    onClick={() => toggleTooth(fdi)}
                                    disabled={disabled}
                                    className={cn(
                                        'flex size-9 flex-col items-center justify-center rounded-md border text-[11px] font-medium transition-colors',
                                        active
                                            ? 'border-emerald-500 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200'
                                            : 'border-border/60 bg-muted/40 text-muted-foreground hover:bg-muted',
                                        disabled && 'cursor-default opacity-70',
                                    )}
                                    title={`FDI ${fdi}`}
                                >
                                    {fdi}
                                </button>
                            );
                        })}
                    </div>
                ))}
            </div>
            <p className="text-center text-xs text-muted-foreground">
                {t('ortho.dentition_hint')}
            </p>
        </div>
    );
}

export default DentitionChart;
