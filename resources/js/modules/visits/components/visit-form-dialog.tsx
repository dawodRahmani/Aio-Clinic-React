import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { ShamsiDateInput } from '@/components/ui/shamsi-date-input';
import type { DoctorOption, PatientOption, Visit, VisitFormData } from '../types';

interface VisitFormDialogProps {
    open: boolean;
    onClose: () => void;
    onSubmit: (data: VisitFormData) => void;
    visit?: Visit | null;
    patients: PatientOption[];
    doctors: DoctorOption[];
}

const NO_DOCTOR = 'none';

const defaultFormData: VisitFormData = {
    patient_id: '',
    doctor_id: null,
    visit_date: '',
    complaint: '',
    diagnosis: '',
    prescription: '',
    fee: '',
    notes: '',
};

export function VisitFormDialog({
    open,
    onClose,
    onSubmit,
    visit,
    patients,
    doctors,
}: VisitFormDialogProps) {
    const { t } = useTranslation();
    const isEditing = !!visit;
    const feeLocked = isEditing && visit?.status === 'paid';
    const [form, setForm] = useState<VisitFormData>(defaultFormData);

    useEffect(() => {
        if (visit) {
            setForm({
                patient_id: visit.patient_id,
                doctor_id: visit.doctor_id,
                visit_date: visit.visit_date,
                complaint: visit.complaint ?? '',
                diagnosis: visit.diagnosis ?? '',
                prescription: visit.prescription ?? '',
                fee: visit.fee,
                notes: visit.notes ?? '',
            });
        } else {
            setForm(defaultFormData);
        }
    }, [visit, open]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSubmit(form);
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-lg">
                        {isEditing ? t('visits.editVisit') : t('visits.addVisit')}
                    </DialogTitle>
                    <DialogDescription>
                        {isEditing ? t('visits.editVisitDesc') : t('visits.addVisitDesc')}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-5 mt-2">
                    {/* Patient */}
                    <div className="space-y-2">
                        <Label className="font-medium">{t('visits.patient')}</Label>
                        <Select
                            value={form.patient_id === '' ? '' : String(form.patient_id)}
                            onValueChange={(val) => setForm({ ...form, patient_id: Number(val) })}
                        >
                            <SelectTrigger className="h-10">
                                <SelectValue placeholder={t('visits.selectPatient')} />
                            </SelectTrigger>
                            <SelectContent>
                                {patients.map((patient) => (
                                    <SelectItem key={patient.id} value={String(patient.id)}>
                                        <span>{patient.name}</span>
                                        <span className="text-xs text-muted-foreground ms-2" dir="ltr">
                                            {patient.code}
                                        </span>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Doctor */}
                    <div className="space-y-2">
                        <Label className="font-medium">{t('visits.doctor')}</Label>
                        <Select
                            value={form.doctor_id === null ? NO_DOCTOR : String(form.doctor_id)}
                            onValueChange={(val) =>
                                setForm({ ...form, doctor_id: val === NO_DOCTOR ? null : Number(val) })
                            }
                        >
                            <SelectTrigger className="h-10">
                                <SelectValue placeholder={t('visits.selectDoctor')} />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={NO_DOCTOR}>{t('visits.noDoctor')}</SelectItem>
                                {doctors.map((doctor) => (
                                    <SelectItem key={doctor.id} value={String(doctor.id)}>
                                        {doctor.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Visit Date */}
                    <div className="space-y-2">
                        <Label className="font-medium">{t('visits.visitDate')}</Label>
                        <ShamsiDateInput
                            value={form.visit_date}
                            onChange={(val) => setForm({ ...form, visit_date: val })}
                            className="w-full"
                        />
                    </div>

                    {/* Complaint */}
                    <div className="space-y-2">
                        <Label htmlFor="visit-complaint" className="font-medium">
                            {t('visits.complaint')}
                        </Label>
                        <Input
                            id="visit-complaint"
                            value={form.complaint}
                            onChange={(e) => setForm({ ...form, complaint: e.target.value })}
                            className="h-10"
                            placeholder={t('visits.complaint')}
                        />
                    </div>

                    {/* Diagnosis */}
                    <div className="space-y-2">
                        <Label htmlFor="visit-diagnosis" className="font-medium">
                            {t('visits.diagnosis')}
                        </Label>
                        <Input
                            id="visit-diagnosis"
                            value={form.diagnosis}
                            onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
                            className="h-10"
                            placeholder={t('visits.diagnosis')}
                        />
                    </div>

                    {/* Prescription */}
                    <div className="space-y-2">
                        <Label htmlFor="visit-prescription" className="font-medium">
                            {t('visits.prescription')}
                        </Label>
                        <Textarea
                            id="visit-prescription"
                            value={form.prescription}
                            onChange={(e) => setForm({ ...form, prescription: e.target.value })}
                            rows={3}
                            placeholder={t('visits.prescriptionPlaceholder')}
                        />
                    </div>

                    {/* Fee */}
                    <div className="space-y-2">
                        <Label htmlFor="visit-fee" className="font-medium">
                            {t('visits.fee')}
                        </Label>
                        <Input
                            id="visit-fee"
                            type="number"
                            value={form.fee}
                            onChange={(e) =>
                                setForm({ ...form, fee: e.target.value ? Number(e.target.value) : '' })
                            }
                            required
                            min={0}
                            disabled={feeLocked}
                            dir="ltr"
                            className="h-10 text-left"
                            placeholder="0"
                        />
                    </div>

                    {/* Notes */}
                    <div className="space-y-2">
                        <Label htmlFor="visit-notes" className="font-medium">
                            {t('visits.notes')}
                        </Label>
                        <Input
                            id="visit-notes"
                            value={form.notes}
                            onChange={(e) => setForm({ ...form, notes: e.target.value })}
                            className="h-10"
                            placeholder={t('visits.notes')}
                        />
                    </div>

                    <DialogFooter className="gap-2 pt-4">
                        <Button type="button" variant="outline" onClick={onClose}>
                            {t('common.cancel')}
                        </Button>
                        <Button
                            type="submit"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                        >
                            {t('common.save')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
