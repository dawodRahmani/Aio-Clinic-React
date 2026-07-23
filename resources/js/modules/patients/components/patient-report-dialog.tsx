import { FileDown } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { formatShamsiDate } from '@/lib/date';
import type { TreatmentPlanRow } from '@/modules/treatment-plans/types';

/** Report sections, in the order they print. */
const SECTIONS = [
    'info',
    'medical',
    'dental_chart',
    'treatments',
    'payments',
    'prescriptions',
    'visit_notes',
    'appointments',
    'ortho',
    'follow_ups',
    'files',
] as const;

type Section = (typeof SECTIONS)[number];

interface PatientReportDialogProps {
    open: boolean;
    onClose: () => void;
    patientId: number;
    plans: TreatmentPlanRow[];
}

/**
 * Lets the user pick which record sections (and which treatment plans) to
 * include, then opens the printable report in a new tab where the browser can
 * print it or save it as PDF.
 */
export function PatientReportDialog({
    open,
    onClose,
    patientId,
    plans,
}: PatientReportDialogProps) {
    const { t } = useTranslation();

    const [selected, setSelected] = useState<Set<Section>>(
        () => new Set(SECTIONS),
    );
    const [selectedPlans, setSelectedPlans] = useState<Set<number>>(
        () => new Set(plans.map((p) => p.id)),
    );

    const allSelected = selected.size === SECTIONS.length;

    const toggle = (section: Section) => {
        setSelected((prev) => {
            const next = new Set(prev);

            if (next.has(section)) {
                next.delete(section);
            } else {
                next.add(section);
            }

            return next;
        });
    };

    const togglePlan = (id: number) => {
        setSelectedPlans((prev) => {
            const next = new Set(prev);

            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }

            return next;
        });
    };

    const toggleAll = () => {
        setSelected(allSelected ? new Set() : new Set(SECTIONS));
    };

    const generate = () => {
        const sections = SECTIONS.filter((s) => selected.has(s));

        if (sections.length === 0) {
            return;
        }

        const params = new URLSearchParams();
        params.set('sections', sections.join(','));

        // Only send a plan subset when the user narrowed it down.
        if (
            selected.has('treatments') &&
            selectedPlans.size > 0 &&
            selectedPlans.size < plans.length
        ) {
            params.set('plans', [...selectedPlans].join(','));
        }

        window.open(
            `/patients/${patientId}/report?${params.toString()}`,
            '_blank',
        );
        onClose();
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <FileDown className="size-5 text-blue-600" />
                        {t('patient_report.title')}
                    </DialogTitle>
                    <DialogDescription>
                        {t('patient_report.description')}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-1">
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">
                            {t('patient_report.sections_label')}
                        </span>
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs"
                            onClick={toggleAll}
                        >
                            {allSelected
                                ? t('patient_report.clear_all')
                                : t('patient_report.select_all')}
                        </Button>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {SECTIONS.map((section) => (
                            <label
                                key={section}
                                className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border/50 px-3 py-2 hover:bg-muted/40"
                            >
                                <Checkbox
                                    checked={selected.has(section)}
                                    onCheckedChange={() => toggle(section)}
                                />
                                <span className="text-sm">
                                    {t(`patient_report.sections.${section}`)}
                                </span>
                            </label>
                        ))}
                    </div>

                    {/* Which treatment plans */}
                    {selected.has('treatments') && plans.length > 0 && (
                        <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
                            <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                {t('patient_report.which_plans')}
                            </p>
                            <div className="space-y-1.5">
                                {plans.map((plan) => (
                                    <label
                                        key={plan.id}
                                        className="flex cursor-pointer items-center gap-2.5"
                                    >
                                        <Checkbox
                                            checked={selectedPlans.has(plan.id)}
                                            onCheckedChange={() =>
                                                togglePlan(plan.id)
                                            }
                                        />
                                        <span className="text-sm">
                                            {t('treatment.plan')} #{plan.id}
                                            <span className="ms-2 text-xs text-muted-foreground">
                                                {formatShamsiDate(
                                                    plan.start_date,
                                                )}
                                            </span>
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="gap-2">
                    <Button type="button" variant="outline" onClick={onClose}>
                        {t('common.cancel')}
                    </Button>
                    <Button
                        type="button"
                        onClick={generate}
                        disabled={selected.size === 0}
                        className="bg-blue-600 text-white shadow-sm hover:bg-blue-700"
                    >
                        <FileDown className="me-1.5 size-4" />
                        {t('patient_report.generate')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default PatientReportDialog;
