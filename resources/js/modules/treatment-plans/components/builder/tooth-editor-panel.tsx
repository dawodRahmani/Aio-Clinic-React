import { router } from '@inertiajs/react';
import { Stethoscope, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { usePermissions } from '@/hooks/use-permissions';
import { cn } from '@/lib/utils';
import type {
    DentalToothData,
    ToothCondition,
} from '@/modules/dental-chart/types';
import {
    CONDITION_SWATCH_CLASSES,
    TOOTH_CONDITIONS,
} from '@/modules/dental-chart/types';
import type { ServiceOption } from '../../types';
import { ProcedureLines } from './procedure-lines';
import type { LineItem } from './types';

interface ToothEditorPanelProps {
    patientId: number;
    fdi: string | null;
    tooth: DentalToothData | null;
    services: ServiceOption[];
    lines: LineItem[];
    onLinesChange: (next: LineItem[]) => void;
    onClose: () => void;
}

/**
 * The per-tooth editor at the heart of the unified flow: plan procedures for the
 * selected tooth (danfa line-items) AND mark its clinical conditions in one
 * place. Procedures live in the plan's form state; conditions save straight to
 * the patient's shared dental chart. Mount with `key={fdi}` to reset per tooth.
 */
export function ToothEditorPanel({
    patientId,
    fdi,
    tooth,
    services,
    lines,
    onLinesChange,
    onClose,
}: ToothEditorPanelProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    const [conditions, setConditions] = useState<ToothCondition[]>(
        () => (tooth?.conditions as ToothCondition[]) ?? [],
    );
    const [savingConditions, setSavingConditions] = useState(false);

    const canEditChart = can('dental_chart.edit');

    if (!fdi) {
        return (
            <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-border/60 bg-card p-8 text-center text-muted-foreground">
                <div className="mb-3 text-4xl">🦷</div>
                <p className="text-sm">{t('treatment.selectToothHint')}</p>
            </div>
        );
    }

    const toggleCondition = (condition: ToothCondition) =>
        setConditions((prev) =>
            prev.includes(condition)
                ? prev.filter((c) => c !== condition)
                : [...prev, condition],
        );

    const saveConditions = () => {
        setSavingConditions(true);
        router.post(
            `/patients/${patientId}/dental-chart/tooth`,
            {
                tooth_number: fdi,
                conditions,
                // Preserve any surface note recorded elsewhere for this tooth.
                surface_notes: tooth?.surface_notes ?? null,
            },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () =>
                    toast.success(
                        t('dental_chart.tooth_saved', { number: fdi }),
                    ),
                onFinish: () => setSavingConditions(false),
            },
        );
    };

    return (
        <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-base font-semibold">
                    <Stethoscope className="size-4 text-blue-600" />
                    {t('dental_chart.tooth_title', { number: fdi })}
                </h3>
                <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 text-muted-foreground"
                    onClick={onClose}
                    title={t('common.close')}
                >
                    <X className="size-4" />
                </Button>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                {/* Procedures for this tooth */}
                <div>
                    <p className="mb-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                        {t('treatment.procedures')}
                    </p>
                    <ProcedureLines
                        services={services}
                        value={lines}
                        onChange={onLinesChange}
                        scope="specific"
                    />
                </div>

                {/* Tooth conditions — saved to the shared dental chart */}
                <div className="md:border-s md:border-border/60 md:ps-6">
                    <p className="mb-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                        {t('dental_chart.conditions')}
                    </p>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
                        {TOOTH_CONDITIONS.map((condition) => (
                            <label
                                key={condition}
                                className="group flex cursor-pointer items-center gap-2"
                            >
                                <Checkbox
                                    checked={conditions.includes(condition)}
                                    onCheckedChange={() =>
                                        toggleCondition(condition)
                                    }
                                    disabled={!canEditChart}
                                />
                                <span className="flex-1 text-sm text-foreground/80 group-hover:text-foreground">
                                    {t(`dental_chart.${condition}`)}
                                </span>
                                <span
                                    className={cn(
                                        'size-3 flex-shrink-0 rounded-sm',
                                        CONDITION_SWATCH_CLASSES[condition],
                                    )}
                                />
                            </label>
                        ))}
                    </div>

                    {canEditChart && (
                        <Button
                            size="sm"
                            onClick={saveConditions}
                            disabled={savingConditions}
                            className="mt-3 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                        >
                            {t('dental_chart.save_tooth')}
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}

export default ToothEditorPanel;
