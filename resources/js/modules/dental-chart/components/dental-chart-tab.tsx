import { router } from '@inertiajs/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/hooks/use-permissions';
import type { DentalChartData } from '../types';
import { ConditionLegend } from './condition-legend';
import { Odontogram } from './odontogram';
import { ToothPanel } from './tooth-panel';

interface DentalChartTabProps {
    patient: { id: number; full_name: string };
    chart: DentalChartData;
}

/**
 * Patient-profile Dental Chart tab: editable odontogram + per-tooth condition
 * panel + condition legend + chart-level notes. Standalone — the parent
 * (patient-tabs) wires it in and passes `patient.dental_chart` as `chart`.
 * After a save, Inertia reloads bring fresh chart data through props.
 */
export function DentalChartTab({ patient, chart }: DentalChartTabProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    const [selectedTooth, setSelectedTooth] = useState<string | null>(null);
    const [notes, setNotes] = useState(chart.notes ?? '');
    const [savingNotes, setSavingNotes] = useState(false);

    // Keep the notes field in sync when a reload brings fresh chart data
    // (adjust-state-during-render pattern — no effect needed).
    const [prevChartNotes, setPrevChartNotes] = useState(chart.notes);

    if (chart.notes !== prevChartNotes) {
        setPrevChartNotes(chart.notes);
        setNotes(chart.notes ?? '');
    }

    const canEdit = can('dental_chart.edit');

    const handleSaveNotes = () => {
        setSavingNotes(true);
        router.post(
            `/patients/${patient.id}/dental-chart/notes`,
            { notes: notes.trim() === '' ? null : notes },
            {
                preserveScroll: true,
                onSuccess: () => toast.success(t('dental_chart.notes_saved')),
                onFinish: () => setSavingNotes(false),
            },
        );
    };

    return (
        <div className="flex flex-col gap-4 xl:flex-row">
            {/* Chart column */}
            <div className="min-w-0 flex-1 space-y-3">
                <Odontogram
                    teeth={chart.teeth}
                    selectedTooth={selectedTooth}
                    onSelectTooth={setSelectedTooth}
                />

                <ConditionLegend />

                {/* Chart-level notes */}
                <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm">
                    <Label
                        htmlFor="dental-chart-notes"
                        className="mb-1 block font-medium"
                    >
                        {t('dental_chart.chart_notes')}
                    </Label>
                    <Textarea
                        id="dental-chart-notes"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={3}
                        placeholder={t('dental_chart.chart_notes_placeholder')}
                        disabled={!canEdit}
                    />
                    {canEdit && (
                        <div className="mt-2 flex justify-end">
                            <Button
                                size="sm"
                                onClick={handleSaveNotes}
                                disabled={savingNotes}
                                className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                            >
                                {t('dental_chart.save_notes')}
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            {/* Tooth condition panel — keyed so state resets per tooth */}
            <div className="w-full flex-shrink-0 xl:w-72">
                <ToothPanel
                    key={selectedTooth ?? 'none'}
                    patientId={patient.id}
                    toothNumber={selectedTooth}
                    tooth={
                        selectedTooth
                            ? (chart.teeth[selectedTooth] ?? null)
                            : null
                    }
                    onClose={() => setSelectedTooth(null)}
                />
            </div>
        </div>
    );
}

export default DentalChartTab;
