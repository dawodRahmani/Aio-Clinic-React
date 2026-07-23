import { router } from '@inertiajs/react';
import { X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/hooks/use-permissions';
import { cn } from '@/lib/utils';
import type { DentalToothData, ToothCondition } from '../types';
import {
    CONDITION_FILL_CLASSES,
    CONDITION_SWATCH_CLASSES,
    TOOTH_CONDITIONS,
} from '../types';

interface ToothPanelProps {
    patientId: number;
    toothNumber: string | null;
    tooth: DentalToothData | null;
    onClose: () => void;
}

/**
 * Right-hand sticky panel for the selected tooth: the 11 condition
 * checkboxes (with colour swatches), surface-notes textarea and a Save
 * button (gated by `dental_chart.edit`). Renders an empty state when no
 * tooth is selected. Mount with `key={toothNumber}` so state resets per
 * tooth.
 */
export function ToothPanel({
    patientId,
    toothNumber,
    tooth,
    onClose,
}: ToothPanelProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    const [conditions, setConditions] = useState<ToothCondition[]>(
        () => tooth?.conditions ?? [],
    );
    const [surfaceNotes, setSurfaceNotes] = useState(
        () => tooth?.surface_notes ?? '',
    );
    const [saving, setSaving] = useState(false);

    const canEdit = can('dental_chart.edit');

    if (!toothNumber) {
        return (
            <div className="rounded-xl border border-border/50 bg-card p-6 text-center shadow-sm">
                <div className="mb-3 text-4xl">🦷</div>
                <p className="text-sm text-muted-foreground">
                    {t('dental_chart.select_tooth_hint')}
                </p>
            </div>
        );
    }

    const toggleCondition = (condition: ToothCondition) => {
        setConditions((prev) =>
            prev.includes(condition)
                ? prev.filter((c) => c !== condition)
                : [...prev, condition],
        );
    };

    const handleSave = () => {
        setSaving(true);
        router.post(
            `/patients/${patientId}/dental-chart/tooth`,
            {
                tooth_number: toothNumber,
                conditions,
                surface_notes: surfaceNotes.trim() === '' ? null : surfaceNotes,
            },
            {
                preserveScroll: true,
                onSuccess: () =>
                    toast.success(
                        t('dental_chart.tooth_saved', {
                            number: toothNumber,
                        }),
                    ),
                onFinish: () => setSaving(false),
            },
        );
    };

    return (
        <div className="sticky top-4 rounded-xl border border-border/50 bg-card p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-semibold">
                    {t('dental_chart.tooth_title', { number: toothNumber })}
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

            <p className="mb-3 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                {t('dental_chart.conditions')}
            </p>

            <div className="space-y-1.5">
                {TOOTH_CONDITIONS.map((condition) => (
                    <label
                        key={condition}
                        className="group flex cursor-pointer items-center gap-2.5"
                    >
                        <Checkbox
                            checked={conditions.includes(condition)}
                            onCheckedChange={() => toggleCondition(condition)}
                            disabled={!canEdit}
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

            <div className="mt-4">
                <label
                    htmlFor="tooth-surface-notes"
                    className="mb-1 block text-xs font-medium tracking-wider text-muted-foreground uppercase"
                >
                    {t('dental_chart.surface_notes')}
                </label>
                <Textarea
                    id="tooth-surface-notes"
                    value={surfaceNotes}
                    onChange={(e) => setSurfaceNotes(e.target.value)}
                    rows={3}
                    placeholder={t('dental_chart.surface_notes_placeholder')}
                    disabled={!canEdit}
                />
            </div>

            {canEdit && (
                <Button
                    onClick={handleSave}
                    disabled={saving}
                    className="mt-3 w-full bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                >
                    {t('dental_chart.save_tooth')}
                </Button>
            )}

            {conditions.length > 0 && (
                <div className="mt-3 border-t border-border/50 pt-3">
                    <p className="mb-1.5 text-xs text-muted-foreground">
                        {t('dental_chart.active_conditions')}
                    </p>
                    <div className="flex flex-wrap gap-1">
                        {conditions.map((condition) => (
                            <span
                                key={condition}
                                className={cn(
                                    'rounded-full px-2 py-0.5 text-[11px] font-medium',
                                    CONDITION_FILL_CLASSES[condition],
                                )}
                            >
                                {t(`dental_chart.${condition}`)}
                            </span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export default ToothPanel;
