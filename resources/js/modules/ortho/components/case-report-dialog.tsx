import { useForm } from '@inertiajs/react';
import { Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ShamsiDateInput } from '@/components/ui/shamsi-date-input';
import { SignaturePad } from '@/components/ui/signature-pad';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/hooks/use-permissions';
import {
    DIAGNOSTIC_AIDS,
    EXTRAORAL_FIELDS,
    INTRAORAL_FIELDS,
    MALOCCLUSION_FLAGS,
} from '../constants';
import type {
    DentitionMarks,
    ExtraoralExam,
    FlagMap,
    IntraoralExam,
    OrthoRecord,
} from '../types';
import { ChoiceRow } from './choice-row';
import { DentitionChart } from './dentition-chart';

interface CaseReportDialogProps {
    open: boolean;
    onClose: () => void;
    record: OrthoRecord | null;
}

interface CaseFormData {
    // Financials carried through (validateRecord requires them)
    doctor_id: number | null;
    bracket_type: string | null;
    start_date: string | null;
    estimated_end_date: string | null;
    total_fee: number;
    paid_amount: number;
    status: OrthoRecord['status'];
    notes: string | null;
    // Case report
    file_no: string;
    chief_complaint: string;
    medical_history: string;
    dental_history: string;
    extraoral: ExtraoralExam;
    intraoral: IntraoralExam;
    malocclusion: FlagMap;
    dentition: DentitionMarks;
    diagnostic_aids: FlagMap;
    diagnosis: string;
    treatment_objective: string;
    treatment_plan: string;
    consented: boolean;
    consent_date: string;
    patient_signature: string | null;
    doctor_signature: string | null;
}

function fromRecord(record: OrthoRecord): CaseFormData {
    return {
        doctor_id: record.doctor?.id ?? null,
        bracket_type: record.bracket_type,
        start_date: record.start_date,
        estimated_end_date: record.estimated_end_date,
        total_fee: record.total_fee,
        paid_amount: record.paid_amount,
        status: record.status,
        notes: record.notes,
        file_no: record.file_no ?? '',
        chief_complaint: record.chief_complaint ?? '',
        medical_history: record.medical_history ?? '',
        dental_history: record.dental_history ?? '',
        extraoral: record.extraoral ?? {},
        intraoral: record.intraoral ?? {},
        malocclusion: record.malocclusion ?? {},
        dentition: record.dentition ?? {},
        diagnostic_aids: record.diagnostic_aids ?? {},
        diagnosis: record.diagnosis ?? '',
        treatment_objective: record.treatment_objective ?? '',
        treatment_plan: record.treatment_plan ?? '',
        consented: record.consented,
        consent_date: record.consent_date ?? '',
        patient_signature: record.patient_signature,
        doctor_signature: record.doctor_signature,
    };
}

/**
 * Full VIVAN Orthodontic Case Report editor — four tabbed sections mirroring the
 * paper pages, plus the consent step where the patient's drawn signature is
 * captured as proof of acceptance. A signed case locks its signature until the
 * doctor explicitly re-opens consent.
 */
export function CaseReportDialog({
    open,
    onClose,
    record,
}: CaseReportDialogProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const canEdit = can('ortho.edit');

    const form = useForm<CaseFormData>(
        record ? fromRecord(record) : ({} as CaseFormData),
    );
    const { data, setData } = form;

    const [consentUnlocked, setConsentUnlocked] = useState(false);

    useEffect(() => {
        if (open && record) {
            form.clearErrors();
            form.setData(fromRecord(record));
            setConsentUnlocked(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, record]);

    if (!record) {
        return null;
    }

    const signatureLocked =
        record.consented && !!record.patient_signature && !consentUnlocked;

    const patchField = <K extends keyof CaseFormData>(
        key: K,
        value: CaseFormData[K],
    ) => setData(key, value as never);

    const setExtraoral = (key: string, value: string | null) =>
        setData('extraoral', { ...data.extraoral, [key]: value });

    const setIntraoral = (key: string, value: string) =>
        setData('intraoral', { ...data.intraoral, [key]: value });

    const toggleFlag = (
        field: 'malocclusion' | 'diagnostic_aids',
        key: string,
        checked: boolean,
    ) => setData(field, { ...data[field], [key]: checked });

    const handleSubmit = () => {
        form.transform((d) => ({
            ...d,
            file_no: d.file_no || null,
            chief_complaint: d.chief_complaint || null,
            medical_history: d.medical_history || null,
            dental_history: d.dental_history || null,
            diagnosis: d.diagnosis || null,
            treatment_objective: d.treatment_objective || null,
            treatment_plan: d.treatment_plan || null,
            consent_date: d.consent_date || null,
            // Stamp consent date automatically when signing without one.
            ...(d.consented && !d.consent_date
                ? { consent_date: new Date().toLocaleDateString('en-CA') }
                : {}),
        }));

        form.patch(`/ortho-records/${record.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(t('ortho.case_saved'));
                onClose();
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="flex max-h-[94vh] flex-col sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>{t('ortho.case_report')}</DialogTitle>
                    <DialogDescription>
                        {t('ortho.case_report_desc')}
                    </DialogDescription>
                </DialogHeader>

                <Tabs
                    defaultValue="history"
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <TabsList className="w-full justify-start overflow-x-auto">
                        <TabsTrigger value="history">
                            {t('ortho.section_history')}
                        </TabsTrigger>
                        <TabsTrigger value="extraoral">
                            {t('ortho.section_extraoral')}
                        </TabsTrigger>
                        <TabsTrigger value="intraoral">
                            {t('ortho.section_intraoral')}
                        </TabsTrigger>
                        <TabsTrigger value="diagnosis">
                            {t('ortho.section_diagnosis')}
                        </TabsTrigger>
                        <TabsTrigger value="consent">
                            {t('ortho.section_consent')}
                        </TabsTrigger>
                    </TabsList>

                    <div className="mt-3 min-h-0 flex-1 overflow-y-auto pe-1">
                        {/* ── History ── */}
                        <TabsContent value="history" className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label>{t('ortho.file_no')}</Label>
                                    <Input
                                        value={data.file_no}
                                        onChange={(e) =>
                                            patchField(
                                                'file_no',
                                                e.target.value,
                                            )
                                        }
                                        disabled={!canEdit}
                                    />
                                </div>
                            </div>
                            <Field
                                label={t('ortho.chief_complaint')}
                                value={data.chief_complaint}
                                onChange={(v) =>
                                    patchField('chief_complaint', v)
                                }
                                disabled={!canEdit}
                            />
                            <Field
                                label={t('ortho.medical_history')}
                                value={data.medical_history}
                                onChange={(v) =>
                                    patchField('medical_history', v)
                                }
                                disabled={!canEdit}
                            />
                            <Field
                                label={t('ortho.dental_history')}
                                value={data.dental_history}
                                onChange={(v) =>
                                    patchField('dental_history', v)
                                }
                                disabled={!canEdit}
                            />
                        </TabsContent>

                        {/* ── Extra-oral exam ── */}
                        <TabsContent value="extraoral" className="space-y-2">
                            {EXTRAORAL_FIELDS.map((f) => (
                                <ChoiceRow
                                    key={f.key}
                                    fieldKey={f.key}
                                    options={f.options}
                                    value={data.extraoral[f.key]}
                                    onChange={(v) => setExtraoral(f.key, v)}
                                    disabled={!canEdit}
                                />
                            ))}
                        </TabsContent>

                        {/* ── Intra-oral exam ── */}
                        <TabsContent value="intraoral" className="space-y-4">
                            <div className="grid gap-3 sm:grid-cols-2">
                                {INTRAORAL_FIELDS.map((key) => (
                                    <div key={key} className="space-y-1.5">
                                        <Label>{t(`ortho.field.${key}`)}</Label>
                                        <Input
                                            value={data.intraoral[key] ?? ''}
                                            onChange={(e) =>
                                                setIntraoral(
                                                    key,
                                                    e.target.value,
                                                )
                                            }
                                            disabled={!canEdit}
                                            className="h-9"
                                        />
                                    </div>
                                ))}
                            </div>

                            <div className="space-y-2 rounded-xl border border-border/50 bg-card p-4">
                                <h5 className="text-sm font-semibold">
                                    {t('ortho.malocclusion')}
                                </h5>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    {MALOCCLUSION_FLAGS.map((key) => (
                                        <FlagCheckbox
                                            key={key}
                                            id={`maloc-${key}`}
                                            label={t(`ortho.opt.${key}`)}
                                            checked={!!data.malocclusion[key]}
                                            onCheckedChange={(c) =>
                                                toggleFlag(
                                                    'malocclusion',
                                                    key,
                                                    c,
                                                )
                                            }
                                            disabled={!canEdit}
                                        />
                                    ))}
                                </div>
                            </div>

                            <DentitionChart
                                value={data.dentition}
                                onChange={(m) => patchField('dentition', m)}
                                disabled={!canEdit}
                            />
                        </TabsContent>

                        {/* ── Diagnosis ── */}
                        <TabsContent value="diagnosis" className="space-y-4">
                            <div className="space-y-2 rounded-xl border border-border/50 bg-card p-4">
                                <h5 className="text-sm font-semibold">
                                    {t('ortho.diagnostic_aids')}
                                </h5>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                    {DIAGNOSTIC_AIDS.map((key) => (
                                        <FlagCheckbox
                                            key={key}
                                            id={`aid-${key}`}
                                            label={t(`ortho.opt.${key}`)}
                                            checked={
                                                !!data.diagnostic_aids[key]
                                            }
                                            onCheckedChange={(c) =>
                                                toggleFlag(
                                                    'diagnostic_aids',
                                                    key,
                                                    c,
                                                )
                                            }
                                            disabled={!canEdit}
                                        />
                                    ))}
                                </div>
                            </div>
                            <Field
                                label={t('ortho.diagnosis')}
                                value={data.diagnosis}
                                onChange={(v) => patchField('diagnosis', v)}
                                disabled={!canEdit}
                            />
                            <Field
                                label={t('ortho.treatment_objective')}
                                value={data.treatment_objective}
                                onChange={(v) =>
                                    patchField('treatment_objective', v)
                                }
                                disabled={!canEdit}
                            />
                            <Field
                                label={t('ortho.treatment_plan')}
                                value={data.treatment_plan}
                                onChange={(v) =>
                                    patchField('treatment_plan', v)
                                }
                                disabled={!canEdit}
                            />
                        </TabsContent>

                        {/* ── Consent + signature ── */}
                        <TabsContent value="consent" className="space-y-4">
                            <p className="rounded-lg bg-muted/40 p-3 text-sm leading-relaxed text-muted-foreground">
                                {t('ortho.consent_paragraph')}
                            </p>

                            <FlagCheckbox
                                id="ortho-consented"
                                label={t('ortho.consent_confirm')}
                                checked={data.consented}
                                onCheckedChange={(c) =>
                                    patchField('consented', c)
                                }
                                disabled={!canEdit || signatureLocked}
                            />

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label>{t('ortho.consent_date')}</Label>
                                    <ShamsiDateInput
                                        value={data.consent_date}
                                        onChange={(v) =>
                                            patchField('consent_date', v)
                                        }
                                        className="h-10 w-full"
                                    />
                                </div>
                            </div>

                            <div className="grid gap-6 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label>
                                        {t('ortho.patient_signature')}
                                    </Label>
                                    <SignaturePad
                                        value={data.patient_signature}
                                        onChange={(v) =>
                                            patchField('patient_signature', v)
                                        }
                                        readOnly={!canEdit || signatureLocked}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>{t('ortho.doctor_signature')}</Label>
                                    <SignaturePad
                                        value={data.doctor_signature}
                                        onChange={(v) =>
                                            patchField('doctor_signature', v)
                                        }
                                        readOnly={!canEdit || signatureLocked}
                                    />
                                </div>
                            </div>

                            {signatureLocked && canEdit && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setConsentUnlocked(true)}
                                >
                                    <Lock className="me-1.5 size-4" />
                                    {t('ortho.reopen_consent')}
                                </Button>
                            )}
                        </TabsContent>
                    </div>
                </Tabs>

                <DialogFooter className="gap-2 border-t pt-3">
                    <Button type="button" variant="outline" onClick={onClose}>
                        {t('common.close')}
                    </Button>
                    {canEdit && (
                        <Button
                            type="button"
                            onClick={handleSubmit}
                            disabled={form.processing}
                            className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                        >
                            {t('ortho.save_case')}
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

// ── Small local field helpers ────────────────────────────────────────────────

function Field({
    label,
    value,
    onChange,
    disabled,
}: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    disabled?: boolean;
}) {
    return (
        <div className="space-y-1.5">
            <Label>{label}</Label>
            <Textarea
                value={value}
                onChange={(e) => onChange(e.target.value)}
                disabled={disabled}
                rows={2}
            />
        </div>
    );
}

function FlagCheckbox({
    id,
    label,
    checked,
    onCheckedChange,
    disabled,
}: {
    id: string;
    label: string;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    disabled?: boolean;
}) {
    return (
        <label
            htmlFor={id}
            className="flex items-center gap-2 text-sm font-medium"
        >
            <Checkbox
                id={id}
                checked={checked}
                onCheckedChange={(c) => onCheckedChange(c === true)}
                disabled={disabled}
            />
            {label}
        </label>
    );
}

export default CaseReportDialog;
