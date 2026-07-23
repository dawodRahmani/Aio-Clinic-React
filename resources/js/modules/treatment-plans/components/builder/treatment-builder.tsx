import { useForm } from '@inertiajs/react';
import { Layers, Save } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import type { DentalChartData } from '@/modules/dental-chart/types';
import type {
    DoctorOption,
    PatientLite,
    PlanStatus,
    ServiceOption,
} from '../../types';
import type { PlanHeaderData } from '../plan-header-form';
import { PlanHeaderForm } from '../plan-header-form';
import { ProcedureLines } from './procedure-lines';
import { RealisticOdontogram } from './realistic-odontogram';
import { ToothEditorPanel } from './tooth-editor-panel';
import { fdiToPlanKey } from './tooth-map';
import type { GeneralLine, LineItem, ToothSelection } from './types';

interface TreatmentBuilderProps {
    patient: PatientLite;
    services: ServiceOption[];
    doctors: DoctorOption[];
    statuses: PlanStatus[];
    dentalChart: DentalChartData;
    mode: 'create' | 'edit';
    /** POST (create) or PATCH (edit) target. */
    submitUrl: string;
    initialHeader: PlanHeaderData;
    initialSelection: ToothSelection;
    initialGeneral: GeneralLine[];
}

/**
 * The unified, danfa-style treatment builder — one screen: plan header, a
 * realistic-tooth odontogram at the centre, a per-tooth editor (procedures +
 * conditions), general/whole-mouth services, and a live total. Shared by the
 * create and edit pages.
 */
export function TreatmentBuilder({
    patient,
    services,
    doctors,
    statuses,
    dentalChart,
    mode,
    submitUrl,
    initialHeader,
    initialSelection,
    initialGeneral,
}: TreatmentBuilderProps) {
    const { t } = useTranslation();

    const form = useForm<PlanHeaderData>(initialHeader);
    const [selection, setSelection] =
        useState<ToothSelection>(initialSelection);
    const [general, setGeneral] = useState<GeneralLine[]>(initialGeneral);
    const [selectedTooth, setSelectedTooth] = useState<string | null>(null);

    const extraErrors = form.errors as Record<string, string | undefined>;

    // FDI → number of planned procedures, for the tooth badges.
    const procedureCounts = useMemo(() => {
        const counts: Record<string, number> = {};

        for (const [fdi, lines] of Object.entries(selection)) {
            const n = lines.filter((l) => l.service_id).length;

            if (n > 0) {
                counts[fdi] = n;
            }
        }

        return counts;
    }, [selection]);

    const lineTotal = (rows: LineItem[]) =>
        rows.reduce(
            (sum, r) =>
                sum +
                (r.service_id
                    ? (Number(r.price) || 0) * (Number(r.quantity) || 0)
                    : 0),
            0,
        );

    const toothProcedureCount = Object.values(procedureCounts).reduce(
        (a, b) => a + b,
        0,
    );
    const generalCount = general.filter((g) => g.service_id).length;

    const estimatedTotal =
        Object.values(selection).reduce(
            (sum, rows) => sum + lineTotal(rows),
            0,
        ) + lineTotal(general);

    const setToothLines = (next: LineItem[]) => {
        if (!selectedTooth) {
            return;
        }

        setSelection((prev) => ({ ...prev, [selectedTooth]: next }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        form.transform((data) => {
            const items = Object.entries(selection).flatMap(([fdi, lines]) => {
                const { quadrant, tooth_number } = fdiToPlanKey(fdi);

                return lines
                    .filter((l) => l.service_id)
                    .map((l) => ({
                        service_id: l.service_id,
                        quadrant,
                        tooth_number,
                        quantity: l.quantity,
                        price: l.price,
                        note: l.note ?? '',
                    }));
            });

            const general_services = general
                .filter((g) => g.service_id)
                .map((g) => ({
                    id: g.id,
                    service_id: g.service_id,
                    quantity: g.quantity,
                    price: g.price,
                    note: g.note ?? '',
                }));

            return {
                ...data,
                doctor_id: data.doctor_id ? Number(data.doctor_id) : null,
                items,
                general_services,
            };
        });

        form.submit(mode === 'create' ? 'post' : 'patch', submitUrl, {
            preserveScroll: true,
            onSuccess: () =>
                toast.success(
                    t(
                        mode === 'create'
                            ? 'treatment.createSuccess'
                            : 'treatment.updateSuccess',
                    ),
                ),
        });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <PlanHeaderForm
                data={form.data}
                errors={form.errors}
                onChange={(field, value) =>
                    form.setData((prev) => ({ ...prev, [field]: value }))
                }
                doctors={doctors}
                statuses={statuses}
            />

            {/* Full-width chart; the per-tooth editor opens underneath it */}
            <div className="space-y-4">
                <RealisticOdontogram
                    teeth={dentalChart.teeth}
                    procedureCounts={procedureCounts}
                    selectedTooth={selectedTooth}
                    onSelectTooth={(fdi) =>
                        setSelectedTooth((cur) => (cur === fdi ? null : fdi))
                    }
                />

                {selectedTooth && (
                    <ToothEditorPanel
                        key={selectedTooth}
                        patientId={patient.id}
                        fdi={selectedTooth}
                        tooth={dentalChart.teeth[selectedTooth] ?? null}
                        services={services}
                        lines={selection[selectedTooth] ?? []}
                        onLinesChange={setToothLines}
                        onClose={() => setSelectedTooth(null)}
                    />
                )}
            </div>

            {/* General / whole-mouth services */}
            <div className="space-y-2 rounded-xl border border-border/50 bg-card p-4 shadow-sm md:p-6">
                <h3 className="flex items-center gap-2 text-base font-semibold">
                    <Layers className="size-4 text-teal-600" />
                    {t('treatment.generalServices')}
                </h3>
                <p className="text-xs text-muted-foreground">
                    {t('treatment.generalServicesHint')}
                </p>
                <ProcedureLines
                    services={services}
                    value={general}
                    onChange={(next) => setGeneral(next as GeneralLine[])}
                    scope="general"
                />
                <InputError message={extraErrors.general_services} />
                <InputError message={extraErrors.items} />
            </div>

            {/* Summary + save */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border/50 bg-card p-4 shadow-sm">
                <div className="text-sm text-muted-foreground">
                    <span className="me-4">
                        {t('treatment.selectedTreatments')}:{' '}
                        <span className="font-semibold text-foreground">
                            {toothProcedureCount + generalCount}
                        </span>
                    </span>
                    <span>
                        {t('treatment.total')}:{' '}
                        <span className="font-bold text-blue-600 dark:text-blue-400">
                            {estimatedTotal.toLocaleString()}{' '}
                            {t('common.currency')}
                        </span>
                    </span>
                </div>
                <Button
                    type="submit"
                    disabled={form.processing}
                    className="bg-blue-600 text-white shadow-md shadow-blue-500/20 hover:bg-blue-700"
                >
                    <Save className="me-2 size-4" />
                    {t('treatment.savePlan')}
                </Button>
            </div>
        </form>
    );
}

export default TreatmentBuilder;
