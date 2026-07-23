import { router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ClipboardPlus,
    Pencil,
    Plus,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ShamsiDateInput } from '@/components/ui/shamsi-date-input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/hooks/use-permissions';
import { formatShamsiDate } from '@/lib/date';
import type { MedicalHistory, PatientProfile } from '../types/profile';
import { RegistrationBackground } from './registration-background';

const STATUS_BADGES: Record<MedicalHistory['status'], string> = {
    active: 'border-yellow-200 bg-yellow-100 text-yellow-800 dark:border-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
    resolved:
        'border-green-200 bg-green-100 text-green-800 dark:border-green-700 dark:bg-green-900/30 dark:text-green-300',
    chronic:
        'border-red-200 bg-red-100 text-red-800 dark:border-red-700 dark:bg-red-900/30 dark:text-red-300',
};

const STATUSES: MedicalHistory['status'][] = ['active', 'resolved', 'chronic'];

interface HistoryFormData {
    condition: string;
    description: string;
    diagnosis_date: string;
    treatment: string;
    status: MedicalHistory['status'];
    notes: string;
}

function emptyForm(): HistoryFormData {
    return {
        condition: '',
        description: '',
        diagnosis_date: '',
        treatment: '',
        status: 'active',
        notes: '',
    };
}

interface MedicalHistoryTabProps {
    patient: PatientProfile;
}

export function MedicalHistoryTab({ patient }: MedicalHistoryTabProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<MedicalHistory | null>(null);
    const [deleting, setDeleting] = useState<MedicalHistory | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    const form = useForm<HistoryFormData>(emptyForm());
    const { data, setData, errors } = form;

    const histories = patient.medical_histories;
    const canEdit = can('patient.medical_history.edit');
    const canDelete = can('patient.medical_history.delete');
    const showActions = canEdit || canDelete;

    const statusLabel = (status: MedicalHistory['status']) =>
        t(`patients.historyStatus.${status}`);

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData(emptyForm());
        setFormOpen(true);
    };

    const openEdit = (history: MedicalHistory) => {
        setEditing(history);
        form.clearErrors();
        form.setData({
            condition: history.condition,
            description: history.description ?? '',
            diagnosis_date: history.diagnosis_date ?? '',
            treatment: history.treatment ?? '',
            status: history.status,
            notes: history.notes ?? '',
        });
        setFormOpen(true);
    };

    const closeForm = () => {
        setFormOpen(false);
        setEditing(null);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                closeForm();
            },
        };

        if (editing) {
            form.patch(
                `/patients/${patient.id}/medical-histories/${editing.id}`,
                options,
            );
        } else {
            form.post(`/patients/${patient.id}/medical-histories`, options);
        }
    };

    const handleDeleteConfirm = () => {
        if (!deleting) {
            return;
        }

        setDeleteProcessing(true);
        router.delete(
            `/patients/${patient.id}/medical-histories/${deleting.id}`,
            {
                preserveScroll: true,
                onSuccess: () => setDeleting(null),
                onFinish: () => setDeleteProcessing(false),
            },
        );
    };

    return (
        <div className="space-y-6">
            <RegistrationBackground patient={patient} />

            <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">
                    {t('patients.medicalHistory')}
                </h3>
                {can('patient.medical_history.create') && (
                    <Button
                        onClick={openCreate}
                        size="sm"
                        className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                    >
                        <Plus className="me-1.5 size-4" />
                        {t('patients.addMedicalHistory')}
                    </Button>
                )}
            </div>

            {histories.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-border/50 bg-card py-12 text-muted-foreground shadow-sm">
                    <ClipboardPlus className="mb-3 size-10 opacity-30" />
                    <p className="font-medium">
                        {t('patients.noMedicalHistory')}
                    </p>
                </div>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-border/50 bg-card shadow-sm">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/30 hover:bg-muted/30">
                                <TableHead className="font-semibold">
                                    {t('patients.condition')}
                                </TableHead>
                                <TableHead className="font-semibold">
                                    {t('patients.diagnosisDate')}
                                </TableHead>
                                <TableHead className="font-semibold">
                                    {t('patients.status')}
                                </TableHead>
                                <TableHead className="font-semibold">
                                    {t('patients.treatment')}
                                </TableHead>
                                {showActions && (
                                    <TableHead className="font-semibold">
                                        {t('common.actions')}
                                    </TableHead>
                                )}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {histories.map((history) => (
                                <TableRow key={history.id}>
                                    <TableCell>
                                        <span className="font-medium">
                                            {history.condition}
                                        </span>
                                        {history.description && (
                                            <p className="mt-0.5 max-w-64 truncate text-xs text-muted-foreground">
                                                {history.description}
                                            </p>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <span className="text-sm text-muted-foreground">
                                            {formatShamsiDate(
                                                history.diagnosis_date,
                                            )}
                                        </span>
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant="outline"
                                            className={`text-xs font-semibold ${STATUS_BADGES[history.status]}`}
                                        >
                                            {statusLabel(history.status)}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <span className="text-muted-foreground">
                                            {history.treatment || '—'}
                                        </span>
                                    </TableCell>
                                    {showActions && (
                                        <TableCell>
                                            <div className="flex items-center gap-1">
                                                {canEdit && (
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-8 text-blue-600 hover:text-blue-700 dark:text-blue-400"
                                                        onClick={() =>
                                                            openEdit(history)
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
                                                            setDeleting(history)
                                                        }
                                                        title={t(
                                                            'common.delete',
                                                        )}
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </Button>
                                                )}
                                            </div>
                                        </TableCell>
                                    )}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}

            {/* Add / edit dialog */}
            <Dialog open={formOpen} onOpenChange={(o) => !o && closeForm()}>
                <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>
                            {editing
                                ? t('patients.editMedicalHistory')
                                : t('patients.addMedicalHistory')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('patients.medicalHistoryDesc')}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="mt-2 space-y-4">
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="mh-condition"
                                className="font-medium"
                            >
                                {t('patients.condition')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="mh-condition"
                                value={data.condition}
                                onChange={(e) =>
                                    setData('condition', e.target.value)
                                }
                                required
                                className="h-10"
                            />
                            <InputError message={errors.condition} />
                        </div>

                        <div className="space-y-1.5">
                            <Label
                                htmlFor="mh-description"
                                className="font-medium"
                            >
                                {t('patients.description')}
                            </Label>
                            <Textarea
                                id="mh-description"
                                value={data.description}
                                onChange={(e) =>
                                    setData('description', e.target.value)
                                }
                                rows={2}
                            />
                            <InputError message={errors.description} />
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label className="font-medium">
                                    {t('patients.diagnosisDate')}
                                </Label>
                                <ShamsiDateInput
                                    value={data.diagnosis_date}
                                    onChange={(val) =>
                                        setData('diagnosis_date', val)
                                    }
                                    className="h-10 w-full"
                                />
                                <InputError message={errors.diagnosis_date} />
                            </div>

                            <div className="space-y-1.5">
                                <Label className="font-medium">
                                    {t('patients.status')}{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Select
                                    value={data.status}
                                    onValueChange={(val) =>
                                        setData(
                                            'status',
                                            val as MedicalHistory['status'],
                                        )
                                    }
                                >
                                    <SelectTrigger className="h-10 w-full">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {STATUSES.map((status) => (
                                            <SelectItem
                                                key={status}
                                                value={status}
                                            >
                                                {statusLabel(status)}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={errors.status} />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label
                                htmlFor="mh-treatment"
                                className="font-medium"
                            >
                                {t('patients.treatment')}
                            </Label>
                            <Input
                                id="mh-treatment"
                                value={data.treatment}
                                onChange={(e) =>
                                    setData('treatment', e.target.value)
                                }
                                className="h-10"
                            />
                            <InputError message={errors.treatment} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="mh-notes" className="font-medium">
                                {t('patients.notes')}
                            </Label>
                            <Textarea
                                id="mh-notes"
                                value={data.notes}
                                onChange={(e) =>
                                    setData('notes', e.target.value)
                                }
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
                                {t('common.save')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete confirmation */}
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
                            {t('patients.deleteRecordTitle')}
                        </DialogTitle>
                        <DialogDescription className="text-center">
                            {t('patients.deleteRecordConfirm')}
                            {deleting && (
                                <span className="mt-2 block font-semibold text-foreground">
                                    {deleting.condition}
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
