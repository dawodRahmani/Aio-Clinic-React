import { router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    CalendarDays,
    NotebookPen,
    Pencil,
    Plus,
    Stethoscope,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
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
import { SearchableSelect } from '@/components/ui/searchable-select';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/hooks/use-permissions';
import { formatShamsiDate } from '@/lib/date';
import type { VisitNote, VisitNoteAppointmentOption } from '../types';

interface NoteFormData {
    appointment_id: string;
    doctor_id: string;
    chief_complaint: string;
    clinical_findings: string;
    procedures_performed: string;
    anesthesia_type: string;
    anesthesia_dose: string;
    anesthesia_teeth: string;
    patient_instructions: string;
    next_visit_plan: string;
    notes: string;
}

function emptyForm(): NoteFormData {
    return {
        appointment_id: '',
        doctor_id: '',
        chief_complaint: '',
        clinical_findings: '',
        procedures_performed: '',
        anesthesia_type: '',
        anesthesia_dose: '',
        anesthesia_teeth: '',
        patient_instructions: '',
        next_visit_plan: '',
        notes: '',
    };
}

interface VisitNotesTabProps {
    patient: {
        id: number;
        appointments: VisitNoteAppointmentOption[];
    };
    notes: VisitNote[];
    doctors: { id: number; name: string }[];
}

/**
 * Patient-profile Visit Notes tab: SOAP-structured clinical visit notes
 * (S = chief complaint, O = clinical findings, P = procedures + anesthesia
 * + instructions + next-visit plan). Standalone — the parent (patient-tabs)
 * wires it in and passes `patient.visit_notes`.
 */
export function VisitNotesTab({ patient, notes, doctors }: VisitNotesTabProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<VisitNote | null>(null);
    const [deleting, setDeleting] = useState<VisitNote | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    const form = useForm<NoteFormData>(emptyForm());
    const { data, setData, errors } = form;

    const canCreate = can('visit_notes.create');
    const canEdit = can('visit_notes.edit');
    const canDelete = can('visit_notes.delete');

    const doctorOptions = [
        { value: '', label: t('visit_notes.select_doctor') },
        ...doctors.map((d) => ({ value: String(d.id), label: d.name })),
    ];

    const appointmentDate = (id: number | null) => {
        if (id == null) {
            return null;
        }

        const appointment = patient.appointments.find((a) => a.id === id);

        return appointment
            ? formatShamsiDate(appointment.appointment_date)
            : null;
    };

    // ── Form handling ──────────────────────────────────────────

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData(emptyForm());
        setFormOpen(true);
    };

    const openEdit = (note: VisitNote) => {
        setEditing(note);
        form.clearErrors();
        form.setData({
            appointment_id:
                note.appointment_id != null ? String(note.appointment_id) : '',
            doctor_id: note.doctor_id != null ? String(note.doctor_id) : '',
            chief_complaint: note.chief_complaint ?? '',
            clinical_findings: note.clinical_findings ?? '',
            procedures_performed: note.procedures_performed ?? '',
            anesthesia_type: note.anesthesia_type ?? '',
            anesthesia_dose: note.anesthesia_dose ?? '',
            anesthesia_teeth: note.anesthesia_teeth ?? '',
            patient_instructions: note.patient_instructions ?? '',
            next_visit_plan: note.next_visit_plan ?? '',
            notes: note.notes ?? '',
        });
        setFormOpen(true);
    };

    const closeForm = () => {
        setFormOpen(false);
        setEditing(null);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        form.transform((formData) => ({
            ...formData,
            appointment_id: formData.appointment_id
                ? Number(formData.appointment_id)
                : null,
            doctor_id: formData.doctor_id ? Number(formData.doctor_id) : null,
            chief_complaint: formData.chief_complaint || null,
            clinical_findings: formData.clinical_findings || null,
            procedures_performed: formData.procedures_performed || null,
            anesthesia_type: formData.anesthesia_type || null,
            anesthesia_dose: formData.anesthesia_dose || null,
            anesthesia_teeth: formData.anesthesia_teeth || null,
            patient_instructions: formData.patient_instructions || null,
            next_visit_plan: formData.next_visit_plan || null,
            notes: formData.notes || null,
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                closeForm();
                toast.success(t('visit_notes.note_saved'));
            },
        };

        if (editing) {
            form.patch(`/visit-notes/${editing.id}`, options);
        } else {
            form.post(`/patients/${patient.id}/visit-notes`, options);
        }
    };

    const handleDeleteConfirm = () => {
        if (!deleting) {
            return;
        }

        setDeleteProcessing(true);
        router.delete(`/visit-notes/${deleting.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeleting(null);
                toast.success(t('visit_notes.note_deleted'));
            },
            onFinish: () => setDeleteProcessing(false),
        });
    };

    // ── Render ─────────────────────────────────────────────────

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">
                    {t('visit_notes.title')}
                </h3>
                {canCreate && (
                    <Button
                        onClick={openCreate}
                        size="sm"
                        className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                    >
                        <Plus className="me-1.5 size-4" />
                        {t('visit_notes.add_note')}
                    </Button>
                )}
            </div>

            {notes.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-border/50 bg-card py-12 text-muted-foreground shadow-sm">
                    <NotebookPen className="mb-3 size-10 opacity-30" />
                    <p className="font-medium">{t('visit_notes.no_notes')}</p>
                    {canCreate && (
                        <Button
                            onClick={openCreate}
                            size="sm"
                            className="mt-4 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                        >
                            <Plus className="me-1.5 size-4" />
                            {t('visit_notes.add_first_note')}
                        </Button>
                    )}
                </div>
            ) : (
                <div className="space-y-4">
                    {notes.map((note) => {
                        const linkedDate = appointmentDate(note.appointment_id);

                        return (
                            <div
                                key={note.id}
                                className="rounded-xl border border-border/50 bg-card p-4 shadow-sm md:p-5"
                            >
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="min-w-0 flex-1">
                                        {/* Meta badges */}
                                        <div className="mb-2 flex flex-wrap items-center gap-2">
                                            <span className="text-xs font-semibold text-muted-foreground">
                                                {formatShamsiDate(
                                                    note.created_at,
                                                )}
                                            </span>
                                            {note.doctor_name && (
                                                <Badge
                                                    variant="outline"
                                                    className="border-blue-200 bg-blue-100 text-xs font-medium text-blue-700 dark:border-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                                                >
                                                    <Stethoscope className="me-1 size-3" />
                                                    {t('visit_notes.dr_prefix')}{' '}
                                                    {note.doctor_name}
                                                </Badge>
                                            )}
                                            {linkedDate && (
                                                <Badge
                                                    variant="outline"
                                                    className="text-xs text-muted-foreground"
                                                >
                                                    <CalendarDays className="me-1 size-3" />
                                                    {t(
                                                        'visit_notes.appt_prefix',
                                                    )}{' '}
                                                    {linkedDate}
                                                </Badge>
                                            )}
                                        </div>

                                        {/* SOAP previews */}
                                        <div className="space-y-1.5">
                                            {note.chief_complaint && (
                                                <p className="line-clamp-2 text-sm font-medium">
                                                    <span className="me-1.5 text-xs font-bold text-blue-500">
                                                        S
                                                    </span>
                                                    {note.chief_complaint}
                                                </p>
                                            )}
                                            {note.clinical_findings && (
                                                <p className="line-clamp-2 text-sm text-muted-foreground">
                                                    <span className="me-1.5 text-xs font-bold text-green-500">
                                                        O
                                                    </span>
                                                    {note.clinical_findings}
                                                </p>
                                            )}
                                            {note.procedures_performed && (
                                                <p className="line-clamp-2 text-sm text-muted-foreground">
                                                    <span className="me-1.5 text-xs font-bold text-amber-500">
                                                        P
                                                    </span>
                                                    {note.procedures_performed}
                                                </p>
                                            )}
                                            {(note.anesthesia_type ||
                                                note.anesthesia_dose ||
                                                note.anesthesia_teeth) && (
                                                <p className="text-xs text-muted-foreground">
                                                    <span className="font-medium text-foreground">
                                                        {t(
                                                            'visit_notes.anesthesia_type',
                                                        )}
                                                        :{' '}
                                                    </span>
                                                    {[
                                                        note.anesthesia_type,
                                                        note.anesthesia_dose,
                                                        note.anesthesia_teeth,
                                                    ]
                                                        .filter(Boolean)
                                                        .join(' — ')}
                                                </p>
                                            )}
                                            {note.next_visit_plan && (
                                                <p className="line-clamp-2 text-xs text-muted-foreground">
                                                    <span className="font-medium text-foreground">
                                                        {t(
                                                            'visit_notes.next_visit_plan',
                                                        )}
                                                        :{' '}
                                                    </span>
                                                    {note.next_visit_plan}
                                                </p>
                                            )}
                                            {!note.chief_complaint &&
                                                !note.clinical_findings &&
                                                !note.procedures_performed &&
                                                note.notes && (
                                                    <p className="line-clamp-2 text-sm text-muted-foreground">
                                                        {note.notes}
                                                    </p>
                                                )}
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    {(canEdit || canDelete) && (
                                        <div className="flex shrink-0 items-center gap-1 self-start">
                                            {canEdit && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 text-blue-600 hover:text-blue-700 dark:text-blue-400"
                                                    onClick={() =>
                                                        openEdit(note)
                                                    }
                                                    title={t('common.edit')}
                                                >
                                                    <Pencil className="size-4" />
                                                </Button>
                                            )}
                                            {canDelete && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 text-red-600 hover:text-red-700 dark:text-red-400"
                                                    onClick={() =>
                                                        setDeleting(note)
                                                    }
                                                    title={t('common.delete')}
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* ── Add / edit dialog (SOAP form) ────────────────── */}
            <Dialog open={formOpen} onOpenChange={(o) => !o && closeForm()}>
                <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>
                            {editing
                                ? t('visit_notes.edit_note')
                                : t('visit_notes.new_note')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('visit_notes.title')}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="mt-2 space-y-5">
                        {/* Meta row: appointment + doctor */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label className="font-medium">
                                    {t('visit_notes.linked_appointment')}{' '}
                                    <span className="text-xs font-normal text-muted-foreground">
                                        {t('visit_notes.optional')}
                                    </span>
                                </Label>
                                <Select
                                    value={data.appointment_id || 'none'}
                                    onValueChange={(val) =>
                                        setData(
                                            'appointment_id',
                                            val === 'none' ? '' : val,
                                        )
                                    }
                                >
                                    <SelectTrigger className="h-10 w-full">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">
                                            {t('visit_notes.none')}
                                        </SelectItem>
                                        {patient.appointments.map(
                                            (appointment) => (
                                                <SelectItem
                                                    key={appointment.id}
                                                    value={String(
                                                        appointment.id,
                                                    )}
                                                >
                                                    {formatShamsiDate(
                                                        appointment.appointment_date,
                                                    )}
                                                </SelectItem>
                                            ),
                                        )}
                                    </SelectContent>
                                </Select>
                                <InputError message={errors.appointment_id} />
                            </div>

                            <div className="space-y-1.5">
                                <Label className="font-medium">
                                    {t('visit_notes.doctor')}
                                </Label>
                                <SearchableSelect
                                    options={doctorOptions}
                                    value={data.doctor_id}
                                    onValueChange={(val) =>
                                        setData('doctor_id', val)
                                    }
                                    placeholder={t('visit_notes.select_doctor')}
                                    searchPlaceholder={t('common.search')}
                                    className="h-10"
                                />
                                <InputError message={errors.doctor_id} />
                            </div>
                        </div>

                        {/* S — Subjective */}
                        <div className="border-s-4 border-blue-500 ps-4">
                            <p className="mb-2 text-xs font-bold tracking-wider text-blue-600 uppercase dark:text-blue-400">
                                {t('visit_notes.soap_s')}
                            </p>
                            <Textarea
                                value={data.chief_complaint}
                                onChange={(e) =>
                                    setData('chief_complaint', e.target.value)
                                }
                                placeholder={t(
                                    'visit_notes.chief_complaint_placeholder',
                                )}
                                rows={3}
                            />
                            <InputError message={errors.chief_complaint} />
                        </div>

                        {/* O — Objective */}
                        <div className="border-s-4 border-green-500 ps-4">
                            <p className="mb-2 text-xs font-bold tracking-wider text-green-600 uppercase dark:text-green-400">
                                {t('visit_notes.soap_o')}
                            </p>
                            <Textarea
                                value={data.clinical_findings}
                                onChange={(e) =>
                                    setData('clinical_findings', e.target.value)
                                }
                                placeholder={t(
                                    'visit_notes.clinical_findings_placeholder',
                                )}
                                rows={3}
                            />
                            <InputError message={errors.clinical_findings} />
                        </div>

                        {/* P — Plan */}
                        <div className="space-y-4 border-s-4 border-amber-500 ps-4">
                            <p className="text-xs font-bold tracking-wider text-amber-600 uppercase dark:text-amber-400">
                                {t('visit_notes.soap_p')}
                            </p>

                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold">
                                    {t('visit_notes.procedures_performed')}
                                </Label>
                                <Textarea
                                    value={data.procedures_performed}
                                    onChange={(e) =>
                                        setData(
                                            'procedures_performed',
                                            e.target.value,
                                        )
                                    }
                                    placeholder={t(
                                        'visit_notes.procedures_placeholder',
                                    )}
                                    rows={3}
                                />
                                <InputError
                                    message={errors.procedures_performed}
                                />
                            </div>

                            {/* Anesthesia row */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold">
                                        {t('visit_notes.anesthesia_type')}
                                    </Label>
                                    <Input
                                        value={data.anesthesia_type}
                                        onChange={(e) =>
                                            setData(
                                                'anesthesia_type',
                                                e.target.value,
                                            )
                                        }
                                        placeholder={t(
                                            'visit_notes.anesthesia_type_placeholder',
                                        )}
                                        className="h-10"
                                    />
                                    <InputError
                                        message={errors.anesthesia_type}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold">
                                        {t('visit_notes.anesthesia_dose')}
                                    </Label>
                                    <Input
                                        value={data.anesthesia_dose}
                                        onChange={(e) =>
                                            setData(
                                                'anesthesia_dose',
                                                e.target.value,
                                            )
                                        }
                                        placeholder={t(
                                            'visit_notes.anesthesia_dose_placeholder',
                                        )}
                                        className="h-10"
                                    />
                                    <InputError
                                        message={errors.anesthesia_dose}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold">
                                        {t('visit_notes.anesthesia_teeth')}
                                    </Label>
                                    <Input
                                        value={data.anesthesia_teeth}
                                        onChange={(e) =>
                                            setData(
                                                'anesthesia_teeth',
                                                e.target.value,
                                            )
                                        }
                                        placeholder={t(
                                            'visit_notes.anesthesia_teeth_placeholder',
                                        )}
                                        className="h-10"
                                    />
                                    <InputError
                                        message={errors.anesthesia_teeth}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold">
                                    {t('visit_notes.patient_instructions')}
                                </Label>
                                <Textarea
                                    value={data.patient_instructions}
                                    onChange={(e) =>
                                        setData(
                                            'patient_instructions',
                                            e.target.value,
                                        )
                                    }
                                    placeholder={t(
                                        'visit_notes.patient_instructions_placeholder',
                                    )}
                                    rows={2}
                                />
                                <InputError
                                    message={errors.patient_instructions}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold">
                                    {t('visit_notes.next_visit_plan')}
                                </Label>
                                <Textarea
                                    value={data.next_visit_plan}
                                    onChange={(e) =>
                                        setData(
                                            'next_visit_plan',
                                            e.target.value,
                                        )
                                    }
                                    placeholder={t(
                                        'visit_notes.next_visit_placeholder',
                                    )}
                                    rows={2}
                                />
                                <InputError message={errors.next_visit_plan} />
                            </div>
                        </div>

                        {/* Additional notes */}
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">
                                {t('visit_notes.additional_notes')}
                            </Label>
                            <Textarea
                                value={data.notes}
                                onChange={(e) =>
                                    setData('notes', e.target.value)
                                }
                                placeholder={t(
                                    'visit_notes.additional_notes_placeholder',
                                )}
                                rows={2}
                            />
                            <InputError message={errors.notes} />
                        </div>

                        <DialogFooter className="gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={closeForm}
                            >
                                {t('common.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={form.processing}
                                className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                            >
                                {editing
                                    ? t('visit_notes.update_note')
                                    : t('visit_notes.save_note')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* ── Delete confirmation ──────────────────────────── */}
            <Dialog
                open={!!deleting}
                onOpenChange={(o) => !o && setDeleting(null)}
            >
                <DialogContent className="sm:max-w-[420px]">
                    <DialogHeader>
                        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                            <AlertTriangle className="size-6 text-red-600 dark:text-red-400" />
                        </div>
                        <DialogTitle className="text-center">
                            {t('common.delete')}
                        </DialogTitle>
                        <DialogDescription className="text-center">
                            {t('visit_notes.delete_confirm')}
                            {deleting && (
                                <span className="mt-2 block font-semibold text-foreground">
                                    {formatShamsiDate(deleting.created_at)}
                                </span>
                            )}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2 pt-4 sm:justify-center">
                        <Button
                            variant="outline"
                            onClick={() => setDeleting(null)}
                            disabled={deleteProcessing}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleDeleteConfirm}
                            disabled={deleteProcessing}
                            className="bg-red-600 shadow-sm hover:bg-red-700"
                        >
                            {t('common.delete')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default VisitNotesTab;
