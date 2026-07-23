import { Head, useForm, usePage } from '@inertiajs/react';
import { Printer } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import { formatShamsiDate } from '@/lib/date';
import { DrugModal } from '@/modules/prescriptions/components/writer/drug-modal';
import { RxPaper } from '@/modules/prescriptions/components/writer/rx-paper';
import type { PrescriptionWriteForm } from '@/modules/prescriptions/components/writer/rx-paper';
import type {
    ClinicInfo,
    ClinicalTermsGrouped,
    Drug,
    DrugForm,
    PreboundPatient,
    PrescriptionItemInput,
    PrescriptionTemplate,
    WriterMode,
} from '@/modules/prescriptions/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    preboundPatient: PreboundPatient | null;
    drugs: Drug[];
    drugForms: DrugForm[];
    clinicalTerms: ClinicalTermsGrouped;
    templates: PrescriptionTemplate[];
    defaultTemplateId: number | null;
    clinic: ClinicInfo | null;
    frequencies: string[];
    durations: string[];
    instructionOptions: string[];
}

export default function PrescriptionWrite() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const {
        preboundPatient,
        drugs,
        clinicalTerms,
        templates,
        defaultTemplateId,
        clinic,
        frequencies,
        durations,
        instructionOptions,
    } = usePage<Props>().props;

    const form = useForm<PrescriptionWriteForm>({
        mode: 'existing',
        patient_id: preboundPatient?.id ?? null,
        walk_in_name: '',
        walk_in_age: '',
        walk_in_sex: '',
        walk_in_phone: '',
        walk_in_address: '',
        template_id: defaultTemplateId ?? templates[0]?.id ?? null,
        instructions: '',
        vitals: {
            bp: '',
            pr: '',
            rr: '',
            temp: '',
            weight: '',
            height: '',
            spo2: '',
        },
        symptoms: [],
        lab_findings: [],
        diagnoses: [],
        items: [],
    });
    const { data, setData } = form;

    const [selectedPatient, setSelectedPatient] =
        useState<PreboundPatient | null>(preboundPatient);

    // Drug add modal state.
    const [modalOpen, setModalOpen] = useState(false);
    const [modalDrug, setModalDrug] = useState<Drug | null>(null);
    const [modalInitialName, setModalInitialName] = useState('');

    const selectedTemplate =
        templates.find((template) => template.id === data.template_id) ?? null;

    const todayLabel = formatShamsiDate(new Date().toISOString());

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('prescription.newPrescription'), href: '/prescription/new' },
    ];

    const switchMode = (mode: WriterMode) => {
        if (mode === data.mode) {
            return;
        }

        // DCMIS parity: switching modes drops the current patient pick.
        setData((current) => ({ ...current, mode, patient_id: null }));
        setSelectedPatient(null);
    };

    const handleSelectPatient = (patient: PreboundPatient | null) => {
        setSelectedPatient(patient);
        setData('patient_id', patient?.id ?? null);
    };

    const handlePickDrug = (drug: Drug) => {
        setModalDrug(drug);
        setModalInitialName('');
        setModalOpen(true);
    };

    const handleCustomDrug = (query: string) => {
        setModalDrug(null);
        setModalInitialName(query);
        setModalOpen(true);
    };

    const handleAddItem = (item: PrescriptionItemInput) => {
        setData('items', [...data.items, item]);
    };

    const handleSave = () => {
        // Client-side pre-checks (mirrors DCMIS Write::save()).
        if (data.mode === 'existing' && !data.patient_id) {
            toast.error(t('prescription.pickPatient'));

            return;
        }

        if (data.mode === 'walkin' && data.walk_in_name.trim() === '') {
            toast.error(t('prescription.walkInNameRequired'));

            return;
        }

        if (data.items.length === 0) {
            toast.error(t('prescription.addAtLeastOneDrug'));

            return;
        }

        // Server redirects to the print page (auto-prints) on success.
        form.post('/prescriptions', {
            onError: (errors) => {
                const first = Object.values(errors)[0];

                if (first) {
                    toast.error(first);
                }
            },
        });
    };

    const modeButtonClass = (active: boolean) =>
        `rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
            active
                ? 'bg-background text-emerald-700 shadow dark:text-emerald-400'
                : 'text-muted-foreground hover:text-foreground'
        }`;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('prescription.newPrescription')} />

            {/* The whole writer is an LTR surface (paper is a Latin-script Rx). */}
            <div
                dir="ltr"
                className="min-h-full flex-1 bg-slate-100 pb-10 dark:bg-slate-900"
            >
                {/* ── Sticky toolbar ─────────────────────────── */}
                <div className="sticky top-0 z-30 border-b border-border bg-background shadow-sm">
                    <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
                        <div className="flex items-center gap-2">
                            <h1 className="text-base font-bold text-foreground">
                                {t('prescription.newPrescription')}
                            </h1>
                            <span className="text-xs text-muted-foreground">
                                /
                            </span>
                            <div className="inline-flex rounded-lg bg-muted p-0.5">
                                <button
                                    type="button"
                                    onClick={() => switchMode('existing')}
                                    className={modeButtonClass(
                                        data.mode === 'existing',
                                    )}
                                >
                                    {t('prescription.existingPatient')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => switchMode('walkin')}
                                    className={modeButtonClass(
                                        data.mode === 'walkin',
                                    )}
                                >
                                    {t('prescription.walkIn')}
                                </button>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            {templates.length > 0 && (
                                <Select
                                    value={
                                        data.template_id
                                            ? String(data.template_id)
                                            : undefined
                                    }
                                    onValueChange={(value) =>
                                        setData('template_id', Number(value))
                                    }
                                >
                                    <SelectTrigger
                                        size="sm"
                                        className="min-w-36"
                                    >
                                        <SelectValue
                                            placeholder={t(
                                                'prescription.template',
                                            )}
                                        />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {templates.map((template) => (
                                            <SelectItem
                                                key={template.id}
                                                value={String(template.id)}
                                            >
                                                {template.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}

                            {can('prescription.create') && (
                                <Button
                                    type="button"
                                    onClick={handleSave}
                                    disabled={form.processing}
                                    className="bg-emerald-700 font-bold text-white shadow hover:bg-emerald-600"
                                >
                                    <Printer className="me-1 size-4" />
                                    {t('prescription.saveAndPrint')}
                                </Button>
                            )}
                        </div>
                    </div>
                </div>

                {/* ── Server validation errors ───────────────── */}
                {Object.keys(form.errors).length > 0 && (
                    <div className="mx-auto mt-3 max-w-5xl px-4">
                        <div className="rounded border border-red-300 bg-red-100 px-4 py-2 text-sm text-red-800">
                            {Object.entries(form.errors).map(
                                ([key, message]) => (
                                    <div key={key}>{message}</div>
                                ),
                            )}
                        </div>
                    </div>
                )}

                {/* ── The paper ──────────────────────────────── */}
                <div className="mx-auto max-w-5xl px-4 py-6">
                    <RxPaper
                        form={form}
                        template={selectedTemplate}
                        clinic={clinic}
                        drugs={drugs}
                        clinicalTerms={clinicalTerms}
                        selectedPatient={selectedPatient}
                        onSelectPatient={handleSelectPatient}
                        onPickDrug={handlePickDrug}
                        onCustomDrug={handleCustomDrug}
                        todayLabel={todayLabel}
                    />
                </div>
            </div>

            <DrugModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                drug={modalDrug}
                initialName={modalInitialName}
                frequencies={frequencies}
                durations={durations}
                instructionOptions={instructionOptions}
                onAdd={handleAddItem}
            />
        </AppLayout>
    );
}
