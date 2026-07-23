import { useForm } from '@inertiajs/react';
import type { InertiaFormProps } from '@inertiajs/react';
import { CalendarPlus, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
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
import { ShamsiDateInput } from '@/components/ui/shamsi-date-input';
import { toEnglishDigits } from '@/lib/persian-digits';
import type {
    AppointmentRow,
    AppointmentStatus,
    DoctorOption,
    PatientSearchResult,
} from '../types';
import { PatientContextPanel } from './patient-context-panel';
import { PatientSearch } from './patient-search';

// ─── Shared form data helpers (also used by appointment-form-dialog) ─────────

export interface AppointmentFormData {
    patient_id: string;
    dentist_id: string;
    appointment_date: string;
    appointment_time: string;
    status: AppointmentStatus;
    room: string;
    duration_minutes: string;
}

export function defaultAppointmentFormData(): AppointmentFormData {
    return {
        patient_id: '',
        dentist_id: '',
        appointment_date: new Date().toLocaleDateString('en-CA'), // YYYY-MM-DD (local)
        appointment_time: '',
        status: 'scheduled',
        room: '',
        duration_minutes: '30',
    };
}

export function appointmentFormDataFrom(
    appointment: AppointmentRow,
): AppointmentFormData {
    return {
        patient_id: appointment.patient ? String(appointment.patient.id) : '',
        dentist_id: appointment.dentist ? String(appointment.dentist.id) : '',
        appointment_date: appointment.appointment_date,
        appointment_time: appointment.appointment_time ?? '',
        status: appointment.status,
        room: appointment.room ?? '',
        duration_minutes: appointment.duration_minutes
            ? String(appointment.duration_minutes)
            : '',
    };
}

export function patientFromAppointment(
    appointment: AppointmentRow,
): PatientSearchResult | null {
    if (!appointment.patient) {
        return null;
    }

    return {
        id: appointment.patient.id,
        full_name: appointment.patient.full_name,
        patient_code: appointment.patient.patient_code,
        phone: appointment.patient.phone,
    };
}

const STATUS_OPTIONS: { value: AppointmentStatus; labelKey: string }[] = [
    { value: 'scheduled', labelKey: 'appointments.statusScheduled' },
    { value: 'completed', labelKey: 'appointments.statusCompleted' },
    { value: 'cancelled', labelKey: 'appointments.statusCancelled' },
];

// ─── Shared fields (booking card + create/edit dialog) ───────────────────────

interface AppointmentFormFieldsProps {
    form: InertiaFormProps<AppointmentFormData>;
    doctors: DoctorOption[];
    selectedPatient: PatientSearchResult | null;
    onPatientChange: (patient: PatientSearchResult | null) => void;
    /** Show the Patient Context Panel under the patient field (default true). */
    showContextPanel?: boolean;
}

export function AppointmentFormFields({
    form,
    doctors,
    selectedPatient,
    onPatientChange,
    showContextPanel = true,
}: AppointmentFormFieldsProps) {
    const { t } = useTranslation();
    const { data, setData, errors } = form;

    const numeric = (value: string) =>
        toEnglishDigits(value).replace(/[^0-9]/g, '');

    const handlePatientSelect = (patient: PatientSearchResult) => {
        setData('patient_id', String(patient.id));
        onPatientChange(patient);
    };

    const handlePatientClear = () => {
        setData('patient_id', '');
        onPatientChange(null);
    };

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Patient */}
            <div className="space-y-1.5 sm:col-span-2">
                <Label className="font-medium">
                    {t('appointments.patient')}{' '}
                    <span className="text-red-500">*</span>
                </Label>
                <PatientSearch
                    selected={selectedPatient}
                    onSelect={handlePatientSelect}
                    onClear={handlePatientClear}
                />
                <InputError message={errors.patient_id} />
                {showContextPanel && selectedPatient && (
                    <div className="pt-2">
                        <PatientContextPanel patientId={selectedPatient.id} />
                    </div>
                )}
            </div>

            {/* Dentist */}
            <div className="space-y-1.5">
                <Label className="font-medium">
                    {t('appointments.doctor')}
                </Label>
                <SearchableSelect
                    options={doctors.map((doctor) => ({
                        value: String(doctor.id),
                        label: doctor.name,
                    }))}
                    value={data.dentist_id}
                    onValueChange={(val) => setData('dentist_id', val)}
                    placeholder={t('appointments.selectDoctor')}
                    searchPlaceholder={t('common.search')}
                    className="h-10"
                />
                <InputError message={errors.dentist_id} />
            </div>

            {/* Status */}
            <div className="space-y-1.5">
                <Label className="font-medium">
                    {t('appointments.status')}
                </Label>
                <Select
                    value={data.status}
                    onValueChange={(val) =>
                        setData('status', val as AppointmentStatus)
                    }
                >
                    <SelectTrigger className="h-10 w-full">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {STATUS_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                                {t(option.labelKey)}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <InputError message={errors.status} />
            </div>

            {/* Date */}
            <div className="space-y-1.5">
                <Label className="font-medium">
                    {t('appointments.date')}{' '}
                    <span className="text-red-500">*</span>
                </Label>
                <ShamsiDateInput
                    value={data.appointment_date}
                    onChange={(val) => setData('appointment_date', val)}
                    className="h-10 w-full"
                />
                <InputError message={errors.appointment_date} />
            </div>

            {/* Time — slot-collision errors from the server land here */}
            <div className="space-y-1.5">
                <Label htmlFor="appt-time" className="font-medium">
                    {t('appointments.time')}{' '}
                    <span className="text-red-500">*</span>
                </Label>
                <Input
                    id="appt-time"
                    type="time"
                    value={data.appointment_time}
                    onChange={(e) =>
                        setData('appointment_time', e.target.value)
                    }
                    dir="ltr"
                    className="h-10 text-left"
                />
                <InputError message={errors.appointment_time} />
            </div>

            {/* Room (optional) */}
            <div className="space-y-1.5">
                <Label htmlFor="appt-room" className="font-medium">
                    {t('appointments.room')}
                </Label>
                <Input
                    id="appt-room"
                    value={data.room}
                    onChange={(e) => setData('room', e.target.value)}
                    className="h-10"
                />
                <InputError message={errors.room} />
            </div>

            {/* Duration (optional) */}
            <div className="space-y-1.5">
                <Label htmlFor="appt-duration" className="font-medium">
                    {t('appointments.durationMinutes')}
                </Label>
                <Input
                    id="appt-duration"
                    value={data.duration_minutes}
                    onChange={(e) =>
                        setData('duration_minutes', numeric(e.target.value))
                    }
                    inputMode="numeric"
                    dir="ltr"
                    className="h-10 text-left"
                />
                <InputError message={errors.duration_minutes} />
            </div>
        </div>
    );
}

// ─── Booking card (top of the appointments page) ─────────────────────────────

interface AppointmentBookingFormProps {
    doctors: DoctorOption[];
}

export function AppointmentBookingForm({
    doctors,
}: AppointmentBookingFormProps) {
    const { t } = useTranslation();

    const form = useForm<AppointmentFormData>(defaultAppointmentFormData());
    const [selectedPatient, setSelectedPatient] =
        useState<PatientSearchResult | null>(null);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        form.post('/appointments', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                setSelectedPatient(null);
                toast.success(t('appointments.createSuccess'));
            },
        });
    };

    return (
        <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm md:p-6">
            <div className="mb-4 flex items-center gap-2">
                <CalendarPlus className="size-5 text-blue-600" />
                <h2 className="text-base font-semibold">
                    {t('appointments.addAppointment')}
                </h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
                <AppointmentFormFields
                    form={form}
                    doctors={doctors}
                    selectedPatient={selectedPatient}
                    onPatientChange={setSelectedPatient}
                />

                <div className="flex justify-end border-t border-border/60 pt-4">
                    <Button
                        type="submit"
                        disabled={form.processing}
                        className="bg-blue-600 text-white shadow-md shadow-blue-500/20 hover:bg-blue-700"
                    >
                        <Plus className="me-2 size-4" />
                        {t('appointments.addAppointment')}
                    </Button>
                </div>
            </form>
        </div>
    );
}
