import { router, useForm, usePage } from '@inertiajs/react';
import { CalendarPlus, CalendarX2, Check, X } from 'lucide-react';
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
import { usePermissions } from '@/hooks/use-permissions';
import { formatShamsiDate } from '@/lib/date';
import type { DoctorOption } from '../types';
import type { PatientAppointment, PatientProfile } from '../types/profile';

const STATUS_BADGES: Record<PatientAppointment['status'], string> = {
    scheduled:
        'border-blue-200 bg-blue-100 text-blue-800 dark:border-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    completed:
        'border-green-200 bg-green-100 text-green-800 dark:border-green-700 dark:bg-green-900/30 dark:text-green-300',
    cancelled:
        'border-red-200 bg-red-100 text-red-800 dark:border-red-700 dark:bg-red-900/30 dark:text-red-300',
};

/** i18n sub-keys under `appointments.*` for the appointment status. */
const STATUS_LABEL_KEYS: Record<PatientAppointment['status'], string> = {
    scheduled: 'statusScheduled',
    completed: 'statusCompleted',
    cancelled: 'statusCancelled',
};

const NO_DOCTOR = 'none';

interface ScheduleFormData {
    patient_id: number;
    appointment_date: string;
    appointment_time: string;
    dentist_id: string;
    room: string;
    duration_minutes: string;
}

interface PatientAppointmentsTabProps {
    patient: PatientProfile;
}

export function PatientAppointmentsTab({ patient }: PatientAppointmentsTabProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();
    // The profile page (`patients/show`) always ships a `doctors` prop.
    const { doctors = [] } = usePage<{ doctors?: DoctorOption[] }>().props;

    const [scheduleOpen, setScheduleOpen] = useState(false);
    const [updatingId, setUpdatingId] = useState<number | null>(null);

    const form = useForm<ScheduleFormData>({
        patient_id: patient.id,
        appointment_date: new Date().toISOString().slice(0, 10),
        appointment_time: '',
        dentist_id: '',
        room: '',
        duration_minutes: '30',
    });
    const { data, setData, errors } = form;

    const appointments = patient.appointments;
    const canEdit = can('appointment.edit');

    const openSchedule = () => {
        form.clearErrors();
        form.reset();
        setScheduleOpen(true);
    };

    const closeSchedule = () => setScheduleOpen(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/appointments', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                closeSchedule();
            },
        });
    };

    const updateStatus = (
        appointment: PatientAppointment,
        status: 'completed' | 'cancelled',
    ) => {
        setUpdatingId(appointment.id);
        router.patch(
            `/appointments/${appointment.id}/status`,
            { status },
            {
                preserveScroll: true,
                onFinish: () => setUpdatingId(null),
            },
        );
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">
                    {t('appointments.title')}
                </h3>
                {can('appointment.create') && (
                    <Button
                        onClick={openSchedule}
                        size="sm"
                        className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                    >
                        <CalendarPlus className="me-1.5 size-4" />
                        {t('appointments.schedule_appointment')}
                    </Button>
                )}
            </div>

            {appointments.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-border/50 bg-card py-12 text-muted-foreground shadow-sm">
                    <CalendarX2 className="mb-3 size-10 opacity-30" />
                    <p className="font-medium">
                        {t('appointments.noAppointments')}
                    </p>
                </div>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-border/50 bg-card shadow-sm">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/30 hover:bg-muted/30">
                                <TableHead className="font-semibold">
                                    {t('appointments.date')}
                                </TableHead>
                                <TableHead className="font-semibold">
                                    {t('appointments.time')}
                                </TableHead>
                                <TableHead className="font-semibold">
                                    {t('appointments.doctor')}
                                </TableHead>
                                <TableHead className="font-semibold">
                                    {t('appointments.room')}
                                </TableHead>
                                <TableHead className="font-semibold">
                                    {t('appointments.duration')}
                                </TableHead>
                                <TableHead className="font-semibold">
                                    {t('appointments.status')}
                                </TableHead>
                                {canEdit && (
                                    <TableHead className="font-semibold">
                                        {t('common.actions')}
                                    </TableHead>
                                )}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {appointments.map((appointment) => (
                                <TableRow key={appointment.id}>
                                    <TableCell className="font-medium">
                                        {formatShamsiDate(
                                            appointment.appointment_date,
                                        )}
                                    </TableCell>
                                    <TableCell dir="ltr">
                                        {appointment.appointment_time ?? '—'}
                                    </TableCell>
                                    <TableCell>
                                        {appointment.dentist?.name ?? (
                                            <span className="text-muted-foreground">
                                                {t('appointments.noDoctor')}
                                            </span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <span className="text-muted-foreground">
                                            {appointment.room || '—'}
                                        </span>
                                    </TableCell>
                                    <TableCell>
                                        <span className="text-muted-foreground">
                                            {appointment.duration_minutes}{' '}
                                            {t('appointments.minutes')}
                                        </span>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-wrap items-center gap-1">
                                            <Badge
                                                variant="outline"
                                                className={`text-xs font-semibold ${STATUS_BADGES[appointment.status]}`}
                                            >
                                                {t(
                                                    `appointments.${STATUS_LABEL_KEYS[appointment.status]}`,
                                                )}
                                            </Badge>
                                            {appointment.check_in_status !==
                                                'scheduled' && (
                                                <Badge
                                                    variant="outline"
                                                    className="text-xs font-medium text-muted-foreground"
                                                >
                                                    {t(
                                                        `appointment_calendar.status_${appointment.check_in_status}`,
                                                    )}
                                                </Badge>
                                            )}
                                        </div>
                                    </TableCell>
                                    {canEdit && (
                                        <TableCell>
                                            {appointment.status ===
                                                'scheduled' && (
                                                <div className="flex items-center gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-8 text-green-600 hover:text-green-700 dark:text-green-400"
                                                        disabled={
                                                            updatingId ===
                                                            appointment.id
                                                        }
                                                        onClick={() =>
                                                            updateStatus(
                                                                appointment,
                                                                'completed',
                                                            )
                                                        }
                                                        title={t(
                                                            'appointments.markCompleted',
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
                                                            appointment.id
                                                        }
                                                        onClick={() =>
                                                            updateStatus(
                                                                appointment,
                                                                'cancelled',
                                                            )
                                                        }
                                                        title={t(
                                                            'appointments.markCancelled',
                                                        )}
                                                    >
                                                        <X className="size-4" />
                                                    </Button>
                                                </div>
                                            )}
                                        </TableCell>
                                    )}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}

            {/* Schedule dialog — patient is fixed, posts to appointments.store */}
            <Dialog
                open={scheduleOpen}
                onOpenChange={(o) => !o && closeSchedule()}
            >
                <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[480px]">
                    <DialogHeader>
                        <DialogTitle>
                            {t('appointments.schedule_appointment')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('appointments.addAppointmentDesc')} —{' '}
                            <span className="font-semibold text-foreground">
                                {patient.full_name}
                            </span>
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="mt-2 space-y-4">
                        {/* Date */}
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('appointments.appointment_date')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <ShamsiDateInput
                                value={data.appointment_date}
                                onChange={(val) =>
                                    setData('appointment_date', val)
                                }
                                className="h-10 w-full"
                            />
                            <InputError message={errors.appointment_date} />
                        </div>

                        {/* Time */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="pa-time"
                                className="font-medium"
                            >
                                {t('appointments.appointment_time')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="pa-time"
                                type="time"
                                value={data.appointment_time}
                                onChange={(e) =>
                                    setData('appointment_time', e.target.value)
                                }
                                required
                                dir="ltr"
                                className="h-10 text-start"
                            />
                            <InputError message={errors.appointment_time} />
                        </div>

                        {/* Doctor */}
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('appointments.dentist')}
                            </Label>
                            <Select
                                value={data.dentist_id || NO_DOCTOR}
                                onValueChange={(val) =>
                                    setData(
                                        'dentist_id',
                                        val === NO_DOCTOR ? '' : val,
                                    )
                                }
                            >
                                <SelectTrigger className="h-10 w-full">
                                    <SelectValue
                                        placeholder={t(
                                            'appointments.select_dentist',
                                        )}
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={NO_DOCTOR}>
                                        {t('appointments.noDoctor')}
                                    </SelectItem>
                                    {doctors.map((doctor) => (
                                        <SelectItem
                                            key={doctor.id}
                                            value={String(doctor.id)}
                                        >
                                            {doctor.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.dentist_id} />
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            {/* Room */}
                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="pa-room"
                                    className="font-medium"
                                >
                                    {t('appointments.room')}
                                </Label>
                                <Input
                                    id="pa-room"
                                    value={data.room}
                                    onChange={(e) =>
                                        setData('room', e.target.value)
                                    }
                                    className="h-10"
                                />
                                <InputError message={errors.room} />
                            </div>

                            {/* Duration */}
                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="pa-duration"
                                    className="font-medium"
                                >
                                    {t('appointments.duration')} (
                                    {t('appointments.minutes')})
                                </Label>
                                <Input
                                    id="pa-duration"
                                    type="number"
                                    min={5}
                                    max={480}
                                    value={data.duration_minutes}
                                    onChange={(e) =>
                                        setData(
                                            'duration_minutes',
                                            e.target.value,
                                        )
                                    }
                                    dir="ltr"
                                    className="h-10 text-start"
                                />
                                <InputError
                                    message={errors.duration_minutes}
                                />
                            </div>
                        </div>

                        <DialogFooter className="gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={closeSchedule}
                            >
                                {t('common.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={
                                    form.processing ||
                                    !data.appointment_date ||
                                    !data.appointment_time
                                }
                                className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                            >
                                {t('common.save')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
