import { router, useForm } from '@inertiajs/react';
import { CalendarClock, CalendarPlus, Check, X } from 'lucide-react';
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
import { formatShamsiDate, formatShamsiDateLong } from '@/lib/date';
import type {
    FollowUp,
    FollowUpStatus,
} from '@/modules/patients/types/follow-up';

interface FollowUpDoctor {
    id: number;
    name: string;
}

interface FollowUpAppointment {
    id: number;
    appointment_date: string | null;
}

interface FollowUpTabProps {
    patient: { id: number };
    followUps: FollowUp[];
    doctors: FollowUpDoctor[];
    appointments: FollowUpAppointment[];
}

const STATUS_BADGES: Record<FollowUpStatus, string> = {
    scheduled:
        'border-blue-200 bg-blue-100 text-blue-800 dark:border-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    completed:
        'border-green-200 bg-green-100 text-green-800 dark:border-green-700 dark:bg-green-900/30 dark:text-green-300',
    cancelled:
        'border-red-200 bg-red-100 text-red-800 dark:border-red-700 dark:bg-red-900/30 dark:text-red-300',
};

const STATUS_FILTERS: ('all' | FollowUpStatus)[] = [
    'all',
    'scheduled',
    'completed',
    'cancelled',
];

const NO_APPOINTMENT = 'none';

/** Shamsi day-of-month for the date circle (from "YYYY/MM/DD"). */
function shamsiDay(date: string): string {
    const parts = formatShamsiDate(date).split('/');

    return parts.length === 3 ? parts[2] : '—';
}

/** "HH:mm[:ss]" → 12h "g:i A". */
function formatTime12(time: string): string {
    if (!time) {
        return '';
    }

    const [hStr, mStr] = time.split(':');
    const hour = Number(hStr);
    const minute = mStr ?? '00';

    if (Number.isNaN(hour)) {
        return time;
    }

    const suffix = hour >= 12 ? 'PM' : 'AM';
    const h12 = hour % 12 === 0 ? 12 : hour % 12;

    return `${h12}:${minute} ${suffix}`;
}

type FollowUpFormData = {
    follow_up_time: string;
    doctor_id: string;
    appointment_id: string;
    status: FollowUpStatus;
    notes: string;
    treatment_progress: string;
};

function defaultFormData(): FollowUpFormData {
    return {
        follow_up_time: '',
        doctor_id: '',
        appointment_id: '',
        status: 'scheduled',
        notes: '',
        treatment_progress: '',
    };
}

/**
 * Patient follow-ups tab — schedule follow-up visits, filter by status and
 * mark them complete / cancelled. Standalone (not wired into patient-tabs).
 */
export function FollowUpTab({
    patient,
    followUps,
    doctors,
    appointments,
}: FollowUpTabProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    const [scheduleOpen, setScheduleOpen] = useState(false);
    const [filter, setFilter] = useState<'all' | FollowUpStatus>('all');
    const [updatingId, setUpdatingId] = useState<number | null>(null);

    const form = useForm<FollowUpFormData>(defaultFormData());
    const { data, setData } = form;
    const errors = form.errors as Record<string, string | undefined>;

    const doctorOptions = doctors.map((d) => ({
        value: String(d.id),
        label: d.name,
    }));

    const visibleFollowUps =
        filter === 'all'
            ? followUps
            : followUps.filter((f) => f.status === filter);

    const openSchedule = () => {
        form.clearErrors();
        form.setData(defaultFormData());
        setScheduleOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(`/patients/${patient.id}/follow-ups`, {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                setScheduleOpen(false);
            },
        });
    };

    const updateStatus = (followUp: FollowUp, status: FollowUpStatus) => {
        setUpdatingId(followUp.id);
        router.patch(
            `/follow-ups/${followUp.id}/status`,
            { status },
            {
                preserveScroll: true,
                onFinish: () => setUpdatingId(null),
            },
        );
    };

    const canEdit = can('patient.follow_ups.edit');

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">
                    {t('follow_up.title')}
                </h3>
                {can('patient.follow_ups.create') && (
                    <Button
                        onClick={openSchedule}
                        size="sm"
                        className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                    >
                        <CalendarPlus className="me-1.5 size-4" />
                        {t('follow_up.schedule')}
                    </Button>
                )}
            </div>

            {/* Status filter */}
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-muted-foreground">
                    {t('follow_up.filter_by_status')}
                </span>
                {STATUS_FILTERS.map((status) => (
                    <Button
                        key={status}
                        type="button"
                        size="sm"
                        variant={filter === status ? 'default' : 'outline'}
                        onClick={() => setFilter(status)}
                        className={
                            filter === status
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : ''
                        }
                    >
                        {t(`follow_up.status_${status}`)}
                    </Button>
                ))}
            </div>

            {/* List */}
            {visibleFollowUps.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-border/50 bg-card py-12 text-muted-foreground shadow-sm">
                    <CalendarClock className="mb-3 size-10 opacity-30" />
                    <p className="font-medium">{t('follow_up.no_follow_ups')}</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {visibleFollowUps.map((followUp) => (
                        <div
                            key={followUp.id}
                            className="rounded-xl border border-border/50 bg-card p-5 shadow-sm"
                        >
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex items-center gap-4">
                                    <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-600 dark:bg-blue-900/40 dark:text-blue-300">
                                        {shamsiDay(followUp.follow_up_date)}
                                    </div>
                                    <div>
                                        <h5 className="text-sm font-medium">
                                            {t('follow_up.appointment_label')}
                                        </h5>
                                        <p className="text-sm text-muted-foreground">
                                            {followUp.doctor?.name ??
                                                t('follow_up.no_doctor')}
                                            {' · '}
                                            <span dir="ltr">
                                                {formatTime12(
                                                    followUp.follow_up_time,
                                                )}
                                            </span>
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {formatShamsiDateLong(
                                                followUp.follow_up_date,
                                            )}
                                        </p>
                                        {followUp.notes && (
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                {t('follow_up.notes_label')}{' '}
                                                {followUp.notes}
                                            </p>
                                        )}
                                        {followUp.treatment_progress && (
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                {t(
                                                    'follow_up.treatment_progress',
                                                )}
                                                : {followUp.treatment_progress}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-col items-end gap-2">
                                    <Badge
                                        variant="outline"
                                        className={`text-xs font-semibold ${STATUS_BADGES[followUp.status]}`}
                                    >
                                        {t(`follow_up.status_${followUp.status}`)}
                                    </Badge>
                                    {canEdit &&
                                        followUp.status === 'scheduled' && (
                                            <div className="flex items-center gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 text-green-600 hover:text-green-700 dark:text-green-400"
                                                    disabled={
                                                        updatingId ===
                                                        followUp.id
                                                    }
                                                    onClick={() =>
                                                        updateStatus(
                                                            followUp,
                                                            'completed',
                                                        )
                                                    }
                                                    title={t(
                                                        'follow_up.complete',
                                                    )}
                                                >
                                                    <Check className="size-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 text-red-600 hover:text-red-700 dark:text-red-400"
                                                    disabled={
                                                        updatingId ===
                                                        followUp.id
                                                    }
                                                    onClick={() =>
                                                        updateStatus(
                                                            followUp,
                                                            'cancelled',
                                                        )
                                                    }
                                                    title={t(
                                                        'follow_up.cancel',
                                                    )}
                                                >
                                                    <X className="size-4" />
                                                </Button>
                                            </div>
                                        )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Schedule dialog */}
            <Dialog
                open={scheduleOpen}
                onOpenChange={(o) => !o && setScheduleOpen(false)}
            >
                <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[480px]">
                    <DialogHeader>
                        <DialogTitle>
                            {t('follow_up.schedule_new')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('follow_up.schedule_description')}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="mt-2 space-y-4">
                        {/* Time */}
                        <div className="space-y-1.5">
                            <Label htmlFor="fu-time" className="font-medium">
                                {t('follow_up.time')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="fu-time"
                                type="time"
                                value={data.follow_up_time}
                                onChange={(e) =>
                                    setData('follow_up_time', e.target.value)
                                }
                                required
                                dir="ltr"
                                className="h-10 text-start"
                            />
                            <InputError message={errors.follow_up_time} />
                        </div>

                        {/* Doctor */}
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('follow_up.doctor')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <SearchableSelect
                                options={doctorOptions}
                                value={data.doctor_id}
                                onValueChange={(val) =>
                                    setData('doctor_id', val)
                                }
                                placeholder={t('follow_up.select_doctor')}
                                searchPlaceholder={t('common.search')}
                            />
                            <InputError message={errors.doctor_id} />
                        </div>

                        {/* Appointment (optional) */}
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('follow_up.appointment')}{' '}
                                <span className="font-normal text-muted-foreground">
                                    {t('follow_up.optional')}
                                </span>
                            </Label>
                            <Select
                                value={data.appointment_id || NO_APPOINTMENT}
                                onValueChange={(val) =>
                                    setData(
                                        'appointment_id',
                                        val === NO_APPOINTMENT ? '' : val,
                                    )
                                }
                            >
                                <SelectTrigger className="h-10 w-full">
                                    <SelectValue
                                        placeholder={t('follow_up.none')}
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={NO_APPOINTMENT}>
                                        {t('follow_up.none')}
                                    </SelectItem>
                                    {appointments.map((appt) => (
                                        <SelectItem
                                            key={appt.id}
                                            value={String(appt.id)}
                                        >
                                            {formatShamsiDate(
                                                appt.appointment_date,
                                            )}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.appointment_id} />
                        </div>

                        {/* Notes */}
                        <div className="space-y-1.5">
                            <Label htmlFor="fu-notes" className="font-medium">
                                {t('follow_up.notes')}
                            </Label>
                            <Textarea
                                id="fu-notes"
                                value={data.notes}
                                onChange={(e) =>
                                    setData('notes', e.target.value)
                                }
                                rows={3}
                            />
                            <InputError message={errors.notes} />
                        </div>

                        {/* Treatment progress */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="fu-progress"
                                className="font-medium"
                            >
                                {t('follow_up.treatment_progress')}
                            </Label>
                            <Textarea
                                id="fu-progress"
                                value={data.treatment_progress}
                                onChange={(e) =>
                                    setData(
                                        'treatment_progress',
                                        e.target.value,
                                    )
                                }
                                rows={3}
                            />
                            <InputError message={errors.treatment_progress} />
                        </div>

                        <DialogFooter className="gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setScheduleOpen(false)}
                            >
                                {t('common.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={
                                    form.processing ||
                                    !data.follow_up_time ||
                                    !data.doctor_id
                                }
                                className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                            >
                                {t('follow_up.schedule')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default FollowUpTab;
