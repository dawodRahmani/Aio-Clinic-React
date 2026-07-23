import { router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    Braces,
    ChevronDown,
    ClipboardList,
    Pencil,
    Plus,
    Printer,
    ShieldCheck,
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
import { Progress } from '@/components/ui/progress';
import { SearchableSelect } from '@/components/ui/searchable-select';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ShamsiDateInput } from '@/components/ui/shamsi-date-input';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/hooks/use-permissions';
import { formatShamsiDate } from '@/lib/date';
import { toEnglishDigits } from '@/lib/persian-digits';
import { cn } from '@/lib/utils';
import { VISIT_PROCEDURES } from '../constants';
import type { OrthoRecord, OrthoRecordStatus, OrthoVisit } from '../types';
import { BRACKET_TYPES } from '../types';
import { CaseReportDialog } from './case-report-dialog';
import { VisitDialog } from './visit-dialog';

const STATUS_BADGES: Record<OrthoRecordStatus, string> = {
    active: 'border-blue-200 bg-blue-100 text-blue-800 dark:border-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    completed:
        'border-green-200 bg-green-100 text-green-800 dark:border-green-700 dark:bg-green-900/30 dark:text-green-300',
    discontinued:
        'border-red-200 bg-red-100 text-red-800 dark:border-red-700 dark:bg-red-900/30 dark:text-red-300',
};

const STATUSES: OrthoRecordStatus[] = ['active', 'completed', 'discontinued'];

interface RecordFormData {
    doctor_id: string;
    bracket_type: string;
    start_date: string;
    estimated_end_date: string;
    total_fee: string;
    paid_amount: string;
    status: OrthoRecordStatus;
    notes: string;
}

function emptyRecordForm(): RecordFormData {
    return {
        doctor_id: '',
        bracket_type: '',
        start_date: '',
        estimated_end_date: '',
        total_fee: '',
        paid_amount: '0',
        status: 'active',
        notes: '',
    };
}

interface OrthoTabProps {
    patient: { id: number };
    records: OrthoRecord[];
    doctors: { id: number; name: string }[];
}

/**
 * Patient-profile Orthodontics tab — case-centric. Each card is one ortho case
 * (financials + progress); its full VIVAN case report opens in a dialog, and its
 * adjustment visits are the page-4 MAX/MAND procedure grid.
 */
export function OrthoTab({ patient, records, doctors }: OrthoTabProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    const [expandedId, setExpandedId] = useState<number | null>(null);

    // Record (financials) dialog
    const [recordFormOpen, setRecordFormOpen] = useState(false);
    const [editingRecord, setEditingRecord] = useState<OrthoRecord | null>(
        null,
    );

    // Case report dialog. `caseOpen` is tracked separately from `caseRecord` so
    // the dialog is never unmounted while still open — unmounting a Radix dialog
    // mid-close leaves `pointer-events: none` stuck on the page (everything
    // becomes unclickable). We keep the record set through the close.
    const [caseRecord, setCaseRecord] = useState<OrthoRecord | null>(null);
    const [caseOpen, setCaseOpen] = useState(false);

    const openCaseReport = (record: OrthoRecord) => {
        setCaseRecord(record);
        setCaseOpen(true);
    };

    // Visit dialog
    const [visitRecordId, setVisitRecordId] = useState<number | null>(null);
    const [editingVisit, setEditingVisit] = useState<OrthoVisit | null>(null);
    const [visitFormOpen, setVisitFormOpen] = useState(false);

    // Delete confirmations
    const [deletingRecord, setDeletingRecord] = useState<OrthoRecord | null>(
        null,
    );
    const [deletingVisit, setDeletingVisit] = useState<OrthoVisit | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    const recordForm = useForm<RecordFormData>(emptyRecordForm());

    const canCreate = can('ortho.create');
    const canEdit = can('ortho.edit');
    const canDelete = can('ortho.delete');

    const currency = t('common.currency');
    const money = (amount: number) =>
        `${Number(amount ?? 0).toLocaleString()} ${currency}`;

    const bracketLabel = (value: string | null) => {
        if (!value) {
            return t('ortho.ortho_treatment');
        }

        const key = value.toLowerCase();

        return (BRACKET_TYPES as readonly string[]).some(
            (b) => b.toLowerCase() === key,
        )
            ? t(`ortho.${key}`)
            : value;
    };

    const doctorOptions = [
        { value: '', label: t('ortho.select_doctor') },
        ...doctors.map((d) => ({ value: String(d.id), label: d.name })),
    ];

    // ── Record dialog ──────────────────────────────────────────
    const openCreateRecord = () => {
        setEditingRecord(null);
        recordForm.clearErrors();
        recordForm.setData(emptyRecordForm());
        setRecordFormOpen(true);
    };

    const openEditRecord = (record: OrthoRecord) => {
        setEditingRecord(record);
        recordForm.clearErrors();
        recordForm.setData({
            doctor_id: record.doctor ? String(record.doctor.id) : '',
            bracket_type: record.bracket_type ?? '',
            start_date: record.start_date ?? '',
            estimated_end_date: record.estimated_end_date ?? '',
            total_fee: String(record.total_fee ?? ''),
            paid_amount: String(record.paid_amount ?? '0'),
            status: record.status,
            notes: record.notes ?? '',
        });
        setRecordFormOpen(true);
    };

    const closeRecordForm = () => {
        setRecordFormOpen(false);
        setEditingRecord(null);
    };

    const handleRecordSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        recordForm.transform((data) => ({
            doctor_id: data.doctor_id ? Number(data.doctor_id) : null,
            bracket_type: data.bracket_type || null,
            start_date: data.start_date || null,
            estimated_end_date: data.estimated_end_date || null,
            total_fee: Number(toEnglishDigits(data.total_fee)) || 0,
            paid_amount: Number(toEnglishDigits(data.paid_amount)) || 0,
            status: data.status,
            notes: data.notes || null,
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                recordForm.reset();
                closeRecordForm();
                toast.success(t('ortho.record_saved'));
            },
        };

        if (editingRecord) {
            recordForm.patch(`/ortho-records/${editingRecord.id}`, options);
        } else {
            recordForm.post(`/patients/${patient.id}/ortho-records`, options);
        }
    };

    const handleDeleteRecord = () => {
        if (!deletingRecord) {
            return;
        }

        setDeleteProcessing(true);
        router.delete(`/ortho-records/${deletingRecord.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeletingRecord(null);
                toast.success(t('ortho.record_deleted'));
            },
            onFinish: () => setDeleteProcessing(false),
        });
    };

    // ── Visit dialog ───────────────────────────────────────────
    const openCreateVisit = (record: OrthoRecord) => {
        setVisitRecordId(record.id);
        setEditingVisit(null);
        setVisitFormOpen(true);
    };

    const openEditVisit = (record: OrthoRecord, visit: OrthoVisit) => {
        setVisitRecordId(record.id);
        setEditingVisit(visit);
        setVisitFormOpen(true);
    };

    const handleDeleteVisit = () => {
        if (!deletingVisit) {
            return;
        }

        setDeleteProcessing(true);
        router.delete(`/ortho-visits/${deletingVisit.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeletingVisit(null);
                toast.success(t('ortho.visit_deleted'));
            },
            onFinish: () => setDeleteProcessing(false),
        });
    };

    // ── Render ─────────────────────────────────────────────────
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">{t('ortho.title')}</h3>
                {canCreate && (
                    <Button
                        onClick={openCreateRecord}
                        size="sm"
                        className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                    >
                        <Plus className="me-1.5 size-4" />
                        {t('ortho.add_record')}
                    </Button>
                )}
            </div>

            {records.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-border/50 bg-card py-12 text-muted-foreground shadow-sm">
                    <Braces className="mb-3 size-10 opacity-30" />
                    <p className="font-medium">{t('ortho.no_records')}</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {records.map((record) => {
                        const expanded = expandedId === record.id;
                        const progress = record.progress_percentage;
                        const clamped =
                            progress == null
                                ? null
                                : Math.min(100, Math.max(0, progress));
                        const visits = [...record.visits].sort((a, b) =>
                            (b.visit_date ?? '').localeCompare(
                                a.visit_date ?? '',
                            ),
                        );

                        return (
                            <div
                                key={record.id}
                                className="overflow-hidden rounded-xl border border-border/50 bg-card shadow-sm"
                            >
                                {/* Header */}
                                <button
                                    type="button"
                                    onClick={() =>
                                        setExpandedId(
                                            expanded ? null : record.id,
                                        )
                                    }
                                    className="flex w-full items-center justify-between gap-3 px-4 py-4 text-start transition-colors hover:bg-muted/40 md:px-6"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
                                            <Braces className="size-5" />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-semibold">
                                                    {bracketLabel(
                                                        record.bracket_type,
                                                    )}
                                                </span>
                                                <Badge
                                                    variant="outline"
                                                    className={`text-xs font-semibold ${STATUS_BADGES[record.status]}`}
                                                >
                                                    {t(
                                                        `ortho.${record.status}`,
                                                    )}
                                                </Badge>
                                                {record.consented && (
                                                    <Badge
                                                        variant="outline"
                                                        className="gap-1 border-emerald-200 bg-emerald-50 text-xs text-emerald-700 dark:border-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300"
                                                    >
                                                        <ShieldCheck className="size-3" />
                                                        {t('ortho.consented')}
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                                {record.doctor && (
                                                    <span>
                                                        {t('ortho.dr_prefix')}{' '}
                                                        {record.doctor.name}
                                                        {record.start_date &&
                                                            ' • '}
                                                    </span>
                                                )}
                                                {record.start_date && (
                                                    <span>
                                                        {t('ortho.started')}{' '}
                                                        {formatShamsiDate(
                                                            record.start_date,
                                                        )}
                                                    </span>
                                                )}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="hidden items-center gap-6 sm:flex">
                                        <Money
                                            label={t('ortho.total')}
                                            value={money(record.total_fee)}
                                        />
                                        <Money
                                            label={t('ortho.paid')}
                                            value={money(record.paid_amount)}
                                            className="text-green-600 dark:text-green-400"
                                        />
                                        <Money
                                            label={t('ortho.remaining')}
                                            value={money(
                                                record.remaining_amount,
                                            )}
                                            className="text-red-600 dark:text-red-400"
                                        />
                                    </div>

                                    <ChevronDown
                                        className={cn(
                                            'size-5 shrink-0 text-muted-foreground transition-transform',
                                            expanded && 'rotate-180',
                                        )}
                                    />
                                </button>

                                {clamped != null && (
                                    <div className="px-4 pb-3 md:px-6">
                                        <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                                            <span>{t('ortho.progress')}</span>
                                            <span>{clamped}%</span>
                                        </div>
                                        <Progress
                                            value={clamped}
                                            className={cn(
                                                'h-2 bg-muted',
                                                record.status === 'completed'
                                                    ? '[&_[data-slot=progress-indicator]]:bg-emerald-500'
                                                    : '[&_[data-slot=progress-indicator]]:bg-blue-500',
                                            )}
                                        />
                                    </div>
                                )}

                                {expanded && (
                                    <div className="border-t border-border/50">
                                        {/* Action bar */}
                                        <div className="flex flex-wrap gap-2 bg-muted/30 px-4 py-3 md:px-6">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    openCaseReport(record)
                                                }
                                                className="border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300"
                                            >
                                                <ClipboardList className="me-1.5 size-4" />
                                                {t('ortho.case_report')}
                                            </Button>
                                            {canCreate && (
                                                <Button
                                                    size="sm"
                                                    onClick={() =>
                                                        openCreateVisit(record)
                                                    }
                                                    className="bg-blue-600 text-white shadow-sm hover:bg-blue-700"
                                                >
                                                    <Plus className="me-1.5 size-4" />
                                                    {t('ortho.log_visit')}
                                                </Button>
                                            )}
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    window.open(
                                                        `/ortho-records/${record.id}/print`,
                                                        '_blank',
                                                    )
                                                }
                                            >
                                                <Printer className="me-1.5 size-4" />
                                                {t('ortho.print')}
                                            </Button>
                                            {canEdit && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        openEditRecord(record)
                                                    }
                                                >
                                                    <Pencil className="me-1.5 size-4" />
                                                    {t('ortho.edit_record_btn')}
                                                </Button>
                                            )}
                                            {canDelete && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="text-red-600 hover:text-red-700 dark:text-red-400"
                                                    onClick={() =>
                                                        setDeletingRecord(
                                                            record,
                                                        )
                                                    }
                                                >
                                                    <Trash2 className="me-1.5 size-4" />
                                                    {t('ortho.delete_record')}
                                                </Button>
                                            )}
                                        </div>

                                        {record.notes && (
                                            <div className="border-t border-border/50 bg-yellow-50 px-4 py-3 text-sm text-muted-foreground md:px-6 dark:bg-yellow-900/20">
                                                <span className="font-medium text-foreground">
                                                    {t('ortho.notes')}:{' '}
                                                </span>
                                                {record.notes}
                                            </div>
                                        )}

                                        {/* Visit grid */}
                                        <div className="px-4 py-4 md:px-6">
                                            <h5 className="mb-3 text-sm font-semibold">
                                                {t('ortho.visit_history')} (
                                                {visits.length})
                                            </h5>
                                            {visits.length === 0 ? (
                                                <p className="text-sm text-muted-foreground italic">
                                                    {t('ortho.no_visits')}
                                                </p>
                                            ) : (
                                                <div className="space-y-3">
                                                    {visits.map((visit) => (
                                                        <VisitCard
                                                            key={visit.id}
                                                            visit={visit}
                                                            canEdit={canEdit}
                                                            canDelete={
                                                                canDelete
                                                            }
                                                            onEdit={() =>
                                                                openEditVisit(
                                                                    record,
                                                                    visit,
                                                                )
                                                            }
                                                            onDelete={() =>
                                                                setDeletingVisit(
                                                                    visit,
                                                                )
                                                            }
                                                        />
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* ── Record (financials) dialog ── */}
            <Dialog
                open={recordFormOpen}
                onOpenChange={(o) => !o && closeRecordForm()}
            >
                <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle>
                            {editingRecord
                                ? t('ortho.edit_record')
                                : t('ortho.new_record')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('ortho.ortho_treatment')}
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={handleRecordSubmit}
                        className="mt-2 space-y-4"
                    >
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label className="font-medium">
                                    {t('ortho.doctor')}
                                </Label>
                                <SearchableSelect
                                    options={doctorOptions}
                                    value={recordForm.data.doctor_id}
                                    onValueChange={(val) =>
                                        recordForm.setData('doctor_id', val)
                                    }
                                    placeholder={t('ortho.select_doctor')}
                                    searchPlaceholder={t('common.search')}
                                    className="h-10"
                                />
                                <InputError
                                    message={recordForm.errors.doctor_id}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label className="font-medium">
                                    {t('ortho.bracket_type')}
                                </Label>
                                <Select
                                    value={recordForm.data.bracket_type}
                                    onValueChange={(val) =>
                                        recordForm.setData('bracket_type', val)
                                    }
                                >
                                    <SelectTrigger className="h-10 w-full">
                                        <SelectValue
                                            placeholder={t('ortho.select_type')}
                                        />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {BRACKET_TYPES.map((type) => (
                                            <SelectItem key={type} value={type}>
                                                {t(
                                                    `ortho.${type.toLowerCase()}`,
                                                )}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError
                                    message={recordForm.errors.bracket_type}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label className="font-medium">
                                    {t('ortho.start_date')}
                                </Label>
                                <ShamsiDateInput
                                    value={recordForm.data.start_date}
                                    onChange={(val) =>
                                        recordForm.setData('start_date', val)
                                    }
                                    className="h-10 w-full"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label className="font-medium">
                                    {t('ortho.estimated_end')}
                                </Label>
                                <ShamsiDateInput
                                    value={recordForm.data.estimated_end_date}
                                    onChange={(val) =>
                                        recordForm.setData(
                                            'estimated_end_date',
                                            val,
                                        )
                                    }
                                    className="h-10 w-full"
                                />
                                <InputError
                                    message={
                                        recordForm.errors.estimated_end_date
                                    }
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="ortho-total-fee"
                                    className="font-medium"
                                >
                                    {t('ortho.total_fee')} ({currency}){' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="ortho-total-fee"
                                    inputMode="decimal"
                                    value={recordForm.data.total_fee}
                                    onChange={(e) =>
                                        recordForm.setData(
                                            'total_fee',
                                            toEnglishDigits(e.target.value),
                                        )
                                    }
                                    required
                                    className="h-10"
                                />
                                <InputError
                                    message={recordForm.errors.total_fee}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="ortho-paid-amount"
                                    className="font-medium"
                                >
                                    {t('ortho.paid_amount')} ({currency}){' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="ortho-paid-amount"
                                    inputMode="decimal"
                                    value={recordForm.data.paid_amount}
                                    onChange={(e) =>
                                        recordForm.setData(
                                            'paid_amount',
                                            toEnglishDigits(e.target.value),
                                        )
                                    }
                                    required
                                    className="h-10"
                                />
                                <InputError
                                    message={recordForm.errors.paid_amount}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label className="font-medium">
                                    {t('ortho.status')}{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Select
                                    value={recordForm.data.status}
                                    onValueChange={(val) =>
                                        recordForm.setData(
                                            'status',
                                            val as OrthoRecordStatus,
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
                                                {t(`ortho.${status}`)}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError
                                    message={recordForm.errors.status}
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label
                                htmlFor="ortho-record-notes"
                                className="font-medium"
                            >
                                {t('ortho.notes')}
                            </Label>
                            <Textarea
                                id="ortho-record-notes"
                                value={recordForm.data.notes}
                                onChange={(e) =>
                                    recordForm.setData('notes', e.target.value)
                                }
                                rows={3}
                            />
                        </div>

                        <DialogFooter className="gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={closeRecordForm}
                            >
                                {t('common.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={recordForm.processing}
                                className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                            >
                                {editingRecord
                                    ? t('ortho.update_record')
                                    : t('ortho.save_record')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* ── Case report dialog ── */}
            <CaseReportDialog
                open={caseOpen}
                onClose={() => setCaseOpen(false)}
                record={caseRecord}
            />

            {/* ── Visit dialog ── */}
            <VisitDialog
                open={visitFormOpen}
                onClose={() => {
                    setVisitFormOpen(false);
                    setEditingVisit(null);
                    setVisitRecordId(null);
                }}
                recordId={visitRecordId}
                visit={editingVisit}
            />

            {/* ── Delete record confirmation ── */}
            <ConfirmDelete
                open={!!deletingRecord}
                title={t('ortho.delete_record')}
                description={t('ortho.confirm_delete_record')}
                highlight={
                    deletingRecord
                        ? bracketLabel(deletingRecord.bracket_type)
                        : ''
                }
                processing={deleteProcessing}
                onCancel={() => setDeletingRecord(null)}
                onConfirm={handleDeleteRecord}
                confirmLabel={t('common.delete')}
                cancelLabel={t('common.cancel')}
            />

            {/* ── Delete visit confirmation ── */}
            <ConfirmDelete
                open={!!deletingVisit}
                title={t('common.delete')}
                description={t('ortho.confirm_delete_visit')}
                highlight={
                    deletingVisit
                        ? formatShamsiDate(deletingVisit.visit_date)
                        : ''
                }
                processing={deleteProcessing}
                onCancel={() => setDeletingVisit(null)}
                onConfirm={handleDeleteVisit}
                confirmLabel={t('common.delete')}
                cancelLabel={t('common.cancel')}
            />
        </div>
    );
}

// ── Small presentational helpers ─────────────────────────────────────────────

function Money({
    label,
    value,
    className,
}: {
    label: string;
    value: string;
    className?: string;
}) {
    return (
        <div className="text-end">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={cn('text-sm font-medium', className)}>{value}</p>
        </div>
    );
}

function VisitCard({
    visit,
    canEdit,
    canDelete,
    onEdit,
    onDelete,
}: {
    visit: OrthoVisit;
    canEdit: boolean;
    canDelete: boolean;
    onEdit: () => void;
    onDelete: () => void;
}) {
    const { t } = useTranslation();

    const archSummary = (arch: 'upper' | 'lower') => {
        const row = visit[arch];

        if (!row) {
            return null;
        }

        const parts = VISIT_PROCEDURES.filter((k) => row[k]).map(
            (k) => `${t(`ortho.proc.${k}`)}: ${row[k]}`,
        );

        return parts.length ? parts.join(' • ') : null;
    };

    const upper = archSummary('upper');
    const lower = archSummary('lower');

    return (
        <div className="rounded-lg border border-border/50 bg-muted/30 p-4">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium">
                            {formatShamsiDate(visit.visit_date)}
                        </span>
                        {visit.next_visit_date && (
                            <Badge
                                variant="outline"
                                className="border-blue-200 bg-blue-100 text-xs text-blue-700 dark:border-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                            >
                                {t('ortho.next_short')}:{' '}
                                {formatShamsiDate(visit.next_visit_date)}
                            </Badge>
                        )}
                    </div>
                    <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                        {upper && (
                            <p>
                                <span className="font-semibold text-foreground">
                                    {t('ortho.upper_arch')}:{' '}
                                </span>
                                {upper}
                            </p>
                        )}
                        {lower && (
                            <p>
                                <span className="font-semibold text-foreground">
                                    {t('ortho.lower_arch')}:{' '}
                                </span>
                                {lower}
                            </p>
                        )}
                        {visit.complications && (
                            <p>
                                <span className="font-semibold text-foreground">
                                    {t('ortho.complications')}:{' '}
                                </span>
                                {visit.complications}
                            </p>
                        )}
                        {visit.comments && (
                            <p>
                                <span className="font-semibold text-foreground">
                                    {t('ortho.comments')}:{' '}
                                </span>
                                {visit.comments}
                            </p>
                        )}
                    </div>
                </div>

                {(canEdit || canDelete) && (
                    <div className="flex shrink-0 items-center gap-1">
                        {canEdit && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-8 text-blue-600 hover:text-blue-700 dark:text-blue-400"
                                onClick={onEdit}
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
                                onClick={onDelete}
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
}

function ConfirmDelete({
    open,
    title,
    description,
    highlight,
    processing,
    onCancel,
    onConfirm,
    confirmLabel,
    cancelLabel,
}: {
    open: boolean;
    title: string;
    description: string;
    highlight: string;
    processing: boolean;
    onCancel: () => void;
    onConfirm: () => void;
    confirmLabel: string;
    cancelLabel: string;
}) {
    return (
        <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
            <DialogContent className="sm:max-w-[420px]">
                <DialogHeader>
                    <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                        <AlertTriangle className="size-6 text-red-600 dark:text-red-400" />
                    </div>
                    <DialogTitle className="text-center">{title}</DialogTitle>
                    <DialogDescription className="text-center">
                        {description}
                        {highlight && (
                            <span className="mt-2 block font-semibold text-foreground">
                                {highlight}
                            </span>
                        )}
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="gap-2 pt-4 sm:justify-center">
                    <Button
                        variant="outline"
                        onClick={onCancel}
                        disabled={processing}
                    >
                        {cancelLabel}
                    </Button>
                    <Button
                        variant="destructive"
                        onClick={onConfirm}
                        disabled={processing}
                        className="bg-red-600 shadow-sm hover:bg-red-700"
                    >
                        {confirmLabel}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default OrthoTab;
