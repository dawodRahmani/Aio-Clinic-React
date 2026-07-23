import { useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type {
    AppointmentRow,
    DoctorOption,
    PatientSearchResult,
} from '../types';
import {
    AppointmentFormFields,
    appointmentFormDataFrom,
    defaultAppointmentFormData,
    patientFromAppointment,
} from './appointment-booking-form';
import type { AppointmentFormData } from './appointment-booking-form';

interface AppointmentFormDialogProps {
    open: boolean;
    onClose: () => void;
    /** When set, the dialog edits this appointment; otherwise it creates one. */
    appointment?: AppointmentRow | null;
    doctors: DoctorOption[];
}

export function AppointmentFormDialog({
    open,
    onClose,
    appointment,
    doctors,
}: AppointmentFormDialogProps) {
    const { t } = useTranslation();
    const isEditing = !!appointment;

    const form = useForm<AppointmentFormData>(defaultAppointmentFormData());
    const [selectedPatient, setSelectedPatient] =
        useState<PatientSearchResult | null>(null);

    useEffect(() => {
        if (!open) {
            return;
        }

        form.clearErrors();
        form.setData(
            appointment
                ? appointmentFormDataFrom(appointment)
                : defaultAppointmentFormData(),
        );
        setSelectedPatient(
            appointment ? patientFromAppointment(appointment) : null,
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [appointment, open]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (isEditing && appointment) {
            form.patch(`/appointments/${appointment.id}`, {
                preserveScroll: true,
                onSuccess: () => {
                    onClose();
                    toast.success(t('appointments.updateSuccess'));
                },
            });
        } else {
            form.post('/appointments', {
                preserveScroll: true,
                onSuccess: () => {
                    form.reset();
                    setSelectedPatient(null);
                    onClose();
                    toast.success(t('appointments.createSuccess'));
                },
            });
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="text-lg">
                        {isEditing
                            ? t('appointments.editAppointment')
                            : t('appointments.addAppointment')}
                    </DialogTitle>
                    <DialogDescription>
                        {isEditing
                            ? t('appointments.editAppointmentDesc')
                            : t('appointments.addAppointmentDesc')}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-2 space-y-5">
                    <AppointmentFormFields
                        form={form}
                        doctors={doctors}
                        selectedPatient={selectedPatient}
                        onPatientChange={setSelectedPatient}
                        showContextPanel={!isEditing}
                    />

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
                            disabled={form.processing}
                            className="bg-blue-600 text-white shadow-sm hover:bg-blue-700"
                        >
                            {t('common.save')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
