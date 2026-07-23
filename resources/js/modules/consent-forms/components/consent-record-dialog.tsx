import { useForm } from '@inertiajs/react';
import { Search, UserRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useDebounce } from '@/hooks/use-debounce';
import { formatShamsiDate } from '@/lib/date';
import type {
    ActiveTemplateOption,
    ConsentPatient,
    PatientConsent,
    TreatmentPlanOption,
} from '../types';

interface ConsentRecordDialogProps {
    open: boolean;
    onClose: () => void;
    /** When set, edit/sign an existing consent instead of creating a new one. */
    consent?: PatientConsent | null;
    activeTemplates: ActiveTemplateOption[];
    /** Patient type-ahead results (page prop, refreshed via `onPatientSearch`). */
    patients: ConsentPatient[];
    /** Treatment plans of the selected patient (page prop, via `onPatientSelect`). */
    treatmentPlans: TreatmentPlanOption[];
    /** Triggers a partial reload of `patients` for the given term (≥2 chars). */
    onPatientSearch: (term: string) => void;
    /** Triggers a partial reload of `treatmentPlans` for the given patient. */
    onPatientSelect: (patientId: number | null) => void;
}

const NO_TEMPLATE = 'none';
const NO_PLAN = 'none';

type ConsentFormData = {
    patient_id: string;
    consent_template_id: string;
    treatment_plan_id: string;
    patient_name_signed: string;
    witnessed_by: string;
    notes: string;
    record_signature: boolean;
};

function defaultFormData(): ConsentFormData {
    return {
        patient_id: '',
        consent_template_id: '',
        treatment_plan_id: '',
        patient_name_signed: '',
        witnessed_by: '',
        notes: '',
        record_signature: false,
    };
}

/** Record a new patient consent, or edit/sign an existing one. */
export function ConsentRecordDialog({
    open,
    onClose,
    consent,
    activeTemplates,
    patients,
    treatmentPlans,
    onPatientSearch,
    onPatientSelect,
}: ConsentRecordDialogProps) {
    const { t } = useTranslation();
    const isEditing = !!consent;

    const form = useForm<ConsentFormData>(defaultFormData());
    const { data, setData } = form;
    const errors = form.errors as Record<string, string | undefined>;

    // Patient type-ahead local state.
    const [patientName, setPatientName] = useState('');
    const [query, setQuery] = useState('');
    const [showResults, setShowResults] = useState(false);
    const debouncedQuery = useDebounce(query, 300);
    const searchRef = useRef<HTMLDivElement>(null);
    const dirtyRef = useRef(false);

    // Reset / prefill whenever the dialog opens.
    useEffect(() => {
        if (!open) {
            return;
        }

        form.clearErrors();

        if (consent) {
            form.setData({
                patient_id: consent.patient ? String(consent.patient.id) : '',
                consent_template_id: consent.template
                    ? String(consent.template.id)
                    : '',
                treatment_plan_id: consent.treatment_plan_id
                    ? String(consent.treatment_plan_id)
                    : '',
                patient_name_signed: consent.patient_name_signed ?? '',
                witnessed_by: consent.witnessed_by ?? '',
                notes: consent.notes ?? '',
                record_signature: !!consent.signed_at,
            });
            setPatientName(
                consent.patient
                    ? `${consent.patient.full_name} ${consent.patient.surname ?? ''}`.trim()
                    : '',
            );

            if (consent.patient) {
                onPatientSelect(consent.patient.id);
            }
        } else {
            form.setData(defaultFormData());
            setPatientName('');
        }

        setQuery('');
        setShowResults(false);
        dirtyRef.current = false;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [consent, open]);

    // Debounced patient search (page-level partial reload).
    useEffect(() => {
        const term = debouncedQuery.trim();

        if (!dirtyRef.current || term.length < 2) {
            return;
        }

        onPatientSearch(term);
        setShowResults(true);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedQuery]);

    // Close the results dropdown on outside click.
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                searchRef.current &&
                !searchRef.current.contains(event.target as Node)
            ) {
                setShowResults(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);

        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectedTemplate = activeTemplates.find(
        (tpl) => String(tpl.id) === data.consent_template_id,
    );

    const pickPatient = (patient: ConsentPatient) => {
        setData('patient_id', String(patient.id));
        setData('treatment_plan_id', '');
        setPatientName(
            `${patient.full_name} ${patient.surname ?? ''}`.trim(),
        );
        setShowResults(false);
        dirtyRef.current = false;
        onPatientSelect(patient.id);
    };

    const clearPatient = () => {
        setData('patient_id', '');
        setData('treatment_plan_id', '');
        setPatientName('');
        setQuery('');
        setShowResults(false);
        dirtyRef.current = false;
        onPatientSelect(null);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onClose();
                toast.success(t('consent.consent_save_success'));
            },
        };

        if (isEditing && consent) {
            form.patch(`/consent-forms/consents/${consent.id}`, options);
        } else {
            form.post('/consent-forms/consents', options);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="text-lg">
                        {isEditing
                            ? t('consent.update_consent')
                            : t('consent.record_consent')}
                    </DialogTitle>
                    <DialogDescription>
                        {t('consent.consent_form_description')}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-2 space-y-4">
                    {/* Patient */}
                    <div className="space-y-1.5">
                        <Label className="font-medium">
                            {t('consent.patient')}{' '}
                            <span className="text-red-500">*</span>
                        </Label>

                        {data.patient_id && patientName ? (
                            <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-700 dark:bg-emerald-900/30">
                                <UserRound className="size-4 text-emerald-700 dark:text-emerald-300" />
                                <span className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
                                    {patientName}
                                </span>
                                <button
                                    type="button"
                                    onClick={clearPatient}
                                    className="ms-auto text-xs font-medium text-red-500 hover:text-red-700 dark:text-red-400"
                                >
                                    {t('consent.change')}
                                </button>
                            </div>
                        ) : (
                            <div ref={searchRef} className="relative">
                                <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={query}
                                    onChange={(e) => {
                                        setQuery(e.target.value);
                                        dirtyRef.current = true;
                                    }}
                                    onFocus={() =>
                                        patients.length > 0 &&
                                        setShowResults(true)
                                    }
                                    placeholder={t(
                                        'consent.patient_search_placeholder',
                                    )}
                                    autoComplete="off"
                                    className="h-10 ps-10"
                                />
                                {showResults && patients.length > 0 && (
                                    <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-md border border-border bg-popover shadow-lg">
                                        <ul className="max-h-48 overflow-y-auto py-1 text-sm">
                                            {patients.map((patient) => (
                                                <li key={patient.id}>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            pickPatient(patient)
                                                        }
                                                        className="flex w-full items-center gap-2 px-3 py-2 text-start transition-colors hover:bg-accent hover:text-accent-foreground"
                                                    >
                                                        <span className="min-w-0 flex-1 truncate font-medium">
                                                            {patient.full_name}{' '}
                                                            {patient.surname}
                                                        </span>
                                                        <span
                                                            className="shrink-0 text-xs text-muted-foreground"
                                                            dir="ltr"
                                                        >
                                                            {
                                                                patient.patient_code
                                                            }
                                                        </span>
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        )}
                        <InputError message={errors.patient_id} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {/* Template */}
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('consent.template')}
                            </Label>
                            <Select
                                value={data.consent_template_id || NO_TEMPLATE}
                                onValueChange={(val) =>
                                    setData(
                                        'consent_template_id',
                                        val === NO_TEMPLATE ? '' : val,
                                    )
                                }
                            >
                                <SelectTrigger className="h-10 w-full">
                                    <SelectValue
                                        placeholder={t(
                                            'consent.select_template',
                                        )}
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={NO_TEMPLATE}>
                                        {t('consent.select_template')}
                                    </SelectItem>
                                    {activeTemplates.map((tpl) => (
                                        <SelectItem
                                            key={tpl.id}
                                            value={String(tpl.id)}
                                        >
                                            {tpl.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.consent_template_id} />
                        </div>

                        {/* Treatment plan */}
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('consent.treatment_plan')}{' '}
                                <span className="font-normal text-muted-foreground">
                                    {t('consent.optional')}
                                </span>
                            </Label>
                            <Select
                                value={data.treatment_plan_id || NO_PLAN}
                                onValueChange={(val) =>
                                    setData(
                                        'treatment_plan_id',
                                        val === NO_PLAN ? '' : val,
                                    )
                                }
                                disabled={!data.patient_id}
                            >
                                <SelectTrigger className="h-10 w-full">
                                    <SelectValue
                                        placeholder={t('consent.none')}
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={NO_PLAN}>
                                        {t('consent.none')}
                                    </SelectItem>
                                    {treatmentPlans.map((plan) => (
                                        <SelectItem
                                            key={plan.id}
                                            value={String(plan.id)}
                                        >
                                            #{plan.id}
                                            {plan.status
                                                ? ` — ${plan.status}`
                                                : ''}
                                            {plan.start_date
                                                ? ` (${formatShamsiDate(plan.start_date)})`
                                                : ''}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.treatment_plan_id} />
                        </div>
                    </div>

                    {/* Template content preview */}
                    {selectedTemplate && (
                        <div className="space-y-1.5">
                            <Label className="text-xs font-medium text-muted-foreground">
                                {t('consent.content_preview')}
                            </Label>
                            <div className="max-h-40 overflow-y-auto rounded-lg border border-border/60 bg-muted/30 p-3 text-sm whitespace-pre-wrap text-muted-foreground">
                                {selectedTemplate.content}
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {/* Signed by */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="consent-signed-by"
                                className="font-medium"
                            >
                                {t('consent.signed_by')}
                            </Label>
                            <Input
                                id="consent-signed-by"
                                value={data.patient_name_signed}
                                onChange={(e) =>
                                    setData(
                                        'patient_name_signed',
                                        e.target.value,
                                    )
                                }
                                placeholder={t('consent.signed_by_placeholder')}
                                className="h-10"
                            />
                            <InputError message={errors.patient_name_signed} />
                        </div>

                        {/* Witnessed by */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="consent-witness"
                                className="font-medium"
                            >
                                {t('consent.witnessed_by')}
                            </Label>
                            <Input
                                id="consent-witness"
                                value={data.witnessed_by}
                                onChange={(e) =>
                                    setData('witnessed_by', e.target.value)
                                }
                                placeholder={t('consent.witness_placeholder')}
                                className="h-10"
                            />
                            <InputError message={errors.witnessed_by} />
                        </div>
                    </div>

                    {/* Mark as signed */}
                    <div className="flex items-center gap-3">
                        <Label
                            htmlFor="consent-signed"
                            className="cursor-pointer font-medium"
                        >
                            {t('consent.mark_as_signed')}
                        </Label>
                        <Switch
                            id="consent-signed"
                            checked={data.record_signature}
                            onCheckedChange={(checked) =>
                                setData('record_signature', checked)
                            }
                        />
                    </div>

                    {/* Notes */}
                    <div className="space-y-1.5">
                        <Label htmlFor="consent-notes" className="font-medium">
                            {t('consent.notes')}
                        </Label>
                        <Textarea
                            id="consent-notes"
                            value={data.notes}
                            onChange={(e) => setData('notes', e.target.value)}
                            placeholder={t('consent.notes_placeholder')}
                            rows={3}
                        />
                        <InputError message={errors.notes} />
                    </div>

                    <DialogFooter className="gap-2 pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            type="submit"
                            disabled={form.processing || !data.patient_id}
                            className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                        >
                            {t('common.save')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
