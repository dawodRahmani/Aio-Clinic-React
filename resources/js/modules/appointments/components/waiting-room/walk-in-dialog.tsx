import { router } from '@inertiajs/react';
import { UserPlus } from 'lucide-react';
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
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { DoctorOption, PatientSearchResult } from '../../types';
import { PatientTypeahead } from '../calendar/patient-typeahead';

const NO_DOCTOR = 'none';

interface WalkInDialogProps {
    open: boolean;
    onClose: () => void;
    doctors: DoctorOption[];
}

/** Walk-in modal: search a patient and add them straight to the waiting room. */
export function WalkInDialog({ open, onClose, doctors }: WalkInDialogProps) {
    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-[420px]">
                {/* Radix unmounts the content when closed, so the form below
                    remounts fresh on every open. */}
                <WalkInForm onClose={onClose} doctors={doctors} />
            </DialogContent>
        </Dialog>
    );
}

function WalkInForm({ onClose, doctors }: Omit<WalkInDialogProps, 'open'>) {
    const { t } = useTranslation();
    const [patient, setPatient] = useState<PatientSearchResult | null>(null);
    const [dentistId, setDentistId] = useState<string>(NO_DOCTOR);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();

        if (!patient) {
            return;
        }

        setSaving(true);
        router.post(
            '/waiting-room/walk-in',
            {
                patient_id: patient.id,
                dentist_id: dentistId === NO_DOCTOR ? null : Number(dentistId),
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
                    <UserPlus className="size-5 text-primary" />
                    {t('waiting_room.add_patient')}
                </DialogTitle>
                <DialogDescription>
                    {t('waiting_room.add_patient_desc')}
                </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="mt-1 space-y-4">
                {/* Patient search */}
                <div className="space-y-1.5">
                    <Label className="text-xs font-medium">
                        {t('waiting_room.patient')}
                    </Label>
                    <PatientTypeahead
                        value={patient}
                        onSelect={setPatient}
                        placeholder={t('waiting_room.search_placeholder')}
                    />
                    {errors.patient_id && (
                        <p className="text-xs text-red-600">
                            {errors.patient_id}
                        </p>
                    )}
                </div>

                {/* Doctor (optional) */}
                <div className="space-y-1.5">
                    <Label className="text-xs font-medium">
                        {t('waiting_room.doctor_optional')}
                    </Label>
                    <Select value={dentistId} onValueChange={setDentistId}>
                        <SelectTrigger className="h-10 w-full">
                            <SelectValue
                                placeholder={t('waiting_room.no_doctor_yet')}
                            />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={NO_DOCTOR}>
                                {t('waiting_room.no_doctor_yet')}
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
                        {t('waiting_room.cancel')}
                    </Button>
                    <Button
                        type="submit"
                        disabled={!patient || saving}
                        className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                    >
                        {t('waiting_room.add_to_waiting')}
                    </Button>
                </DialogFooter>
            </form>
        </>
    );
}
