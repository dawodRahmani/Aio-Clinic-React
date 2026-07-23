import { router } from '@inertiajs/react';
import { CalendarPlus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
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
import type { DoctorOption, PatientSearchResult } from '../../types';
import { PatientTypeahead } from './patient-typeahead';

const NO_DOCTOR = 'none';

interface BookingDialogProps {
    open: boolean;
    onClose: () => void;
    doctors: DoctorOption[];
    /** Prefilled from the clicked slot: "Y-m-d" */
    initialDate: string;
    /** Prefilled from the clicked slot: "HH:mm" or "" */
    initialTime: string;
}

/** Quick booking modal used by the calendar — POSTs to the shared /appointments action. */
export function BookingDialog({
    open,
    onClose,
    doctors,
    initialDate,
    initialTime,
}: BookingDialogProps) {
    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-[440px]">
                {/* Radix unmounts the content when closed, so the form below
                    remounts fresh — and prefilled — on every open. */}
                <BookingForm
                    onClose={onClose}
                    doctors={doctors}
                    initialDate={initialDate}
                    initialTime={initialTime}
                />
            </DialogContent>
        </Dialog>
    );
}

function BookingForm({
    onClose,
    doctors,
    initialDate,
    initialTime,
}: Omit<BookingDialogProps, 'open'>) {
    const { t } = useTranslation();
    const [date, setDate] = useState(initialDate);
    const [time, setTime] = useState(initialTime);
    const [patient, setPatient] = useState<PatientSearchResult | null>(null);
    const [dentistId, setDentistId] = useState<string>(NO_DOCTOR);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();

        if (!patient || !date || !time) {
            return;
        }

        setSaving(true);
        router.post(
            '/appointments',
            {
                patient_id: patient.id,
                dentist_id: dentistId === NO_DOCTOR ? null : Number(dentistId),
                appointment_date: date,
                appointment_time: time,
            },
            {
                preserveScroll: true,
                onSuccess: () => onClose(),
                onError: (errs) => setErrors(errs),
                onFinish: () => setSaving(false),
            },
        );
    }

    return (
        <>
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-lg">
                    <CalendarPlus className="size-5 text-primary" />
                    {t('appointment_calendar.new_appointment')}
                </DialogTitle>
                <DialogDescription>
                    {t('appointment_calendar.new_appointment_desc')}
                </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="mt-1 space-y-4">
                {/* Date + Time */}
                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                        <Label className="text-xs font-medium">
                            {t('appointment_calendar.booking_date')}
                        </Label>
                        <ShamsiDateInput
                            value={date}
                            onChange={setDate}
                            className="h-10 w-full"
                        />
                        {errors.appointment_date && (
                            <p className="text-xs text-red-600">
                                {errors.appointment_date}
                            </p>
                        )}
                    </div>
                    <div className="space-y-1.5">
                        <Label
                            htmlFor="booking-time"
                            className="text-xs font-medium"
                        >
                            {t('appointment_calendar.booking_time')}
                        </Label>
                        <Input
                            id="booking-time"
                            type="time"
                            value={time}
                            onChange={(e) => setTime(e.target.value)}
                            dir="ltr"
                            className="h-10 text-left"
                        />
                        {errors.appointment_time && (
                            <p className="text-xs text-red-600">
                                {errors.appointment_time}
                            </p>
                        )}
                    </div>
                </div>

                {/* Patient type-ahead */}
                <div className="space-y-1.5">
                    <Label className="text-xs font-medium">
                        {t('appointment_calendar.patient_label')}
                    </Label>
                    <PatientTypeahead value={patient} onSelect={setPatient} />
                    {errors.patient_id && (
                        <p className="text-xs text-red-600">
                            {errors.patient_id}
                        </p>
                    )}
                </div>

                {/* Dentist */}
                <div className="space-y-1.5">
                    <Label className="text-xs font-medium">
                        {t('appointment_calendar.dentist_label')}
                    </Label>
                    <Select value={dentistId} onValueChange={setDentistId}>
                        <SelectTrigger className="h-10 w-full">
                            <SelectValue
                                placeholder={t(
                                    'appointment_calendar.no_doctor',
                                )}
                            />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={NO_DOCTOR}>
                                {t('appointment_calendar.no_doctor')}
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
                    {errors.dentist_id && (
                        <p className="text-xs text-red-600">
                            {errors.dentist_id}
                        </p>
                    )}
                </div>

                <DialogFooter className="gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={onClose}>
                        {t('appointment_calendar.cancel')}
                    </Button>
                    <Button
                        type="submit"
                        disabled={!patient || !date || !time || saving}
                        className="bg-blue-600 text-white shadow-sm hover:bg-blue-700"
                    >
                        {t('appointment_calendar.save_booking')}
                    </Button>
                </DialogFooter>
            </form>
        </>
    );
}
