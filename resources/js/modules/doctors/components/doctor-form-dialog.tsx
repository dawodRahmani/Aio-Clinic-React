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
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import type { Doctor, DoctorFormData } from '../types';
import { DOCTOR_SPECIALTIES } from '../types';

interface DoctorFormDialogProps {
    open: boolean;
    onClose: () => void;
    onSubmit: (data: DoctorFormData) => void;
    doctor?: Doctor | null;
    processing?: boolean;
    errors?: Record<string, string>;
}

const defaultFormData: DoctorFormData = {
    name: '',
    email: '',
    password: '',
    phone: '',
    specialty: 'general',
};

export function DoctorFormDialog({
    open,
    onClose,
    onSubmit,
    doctor,
    processing = false,
    errors = {},
}: DoctorFormDialogProps) {
    const { t } = useTranslation();
    const isEditing = !!doctor;
    const [form, setForm] = useState<DoctorFormData>(defaultFormData);
    const [sync, setSync] = useState({ open, id: doctor?.id ?? null });

    // Reset the form when the dialog opens or the target doctor changes.
    if (sync.open !== open || sync.id !== (doctor?.id ?? null)) {
        setSync({ open, id: doctor?.id ?? null });
        setForm(
            doctor
                ? {
                      name: doctor.name,
                      email: doctor.email ?? '',
                      password: '',
                      phone: doctor.phone ?? '',
                      specialty: doctor.specialty ?? 'general',
                  }
                : defaultFormData,
        );
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSubmit(form);
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[480px]">
                <DialogHeader>
                    <DialogTitle className="text-lg">
                        {isEditing
                            ? t('doctors.editDoctor')
                            : t('doctors.addDoctor')}
                    </DialogTitle>
                    <DialogDescription>
                        {t('doctors.formDescription')}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-2 space-y-5">
                    {/* Name */}
                    <div className="space-y-2">
                        <Label htmlFor="doctor-name" className="font-medium">
                            {t('doctors.name')}{' '}
                            <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="doctor-name"
                            value={form.name}
                            onChange={(e) =>
                                setForm({ ...form, name: e.target.value })
                            }
                            required
                            autoComplete="off"
                            className="h-10"
                            placeholder={t('doctors.name')}
                        />
                        {errors.name && (
                            <p className="text-xs text-red-500">
                                {errors.name}
                            </p>
                        )}
                    </div>

                    {/* Phone */}
                    <div className="space-y-2">
                        <Label htmlFor="doctor-phone" className="font-medium">
                            {t('doctors.phone')}
                        </Label>
                        <Input
                            id="doctor-phone"
                            value={form.phone}
                            onChange={(e) =>
                                setForm({ ...form, phone: e.target.value })
                            }
                            autoComplete="off"
                            dir="ltr"
                            className="h-10 text-left"
                            placeholder="07XXXXXXXX"
                        />
                        {errors.phone && (
                            <p className="text-xs text-red-500">
                                {errors.phone}
                            </p>
                        )}
                    </div>

                    {/* Specialty */}
                    <div className="space-y-2">
                        <Label
                            htmlFor="doctor-specialty"
                            className="font-medium"
                        >
                            {t('doctors.specialty')}
                        </Label>
                        <Select
                            value={form.specialty}
                            onValueChange={(val) =>
                                setForm({ ...form, specialty: val })
                            }
                        >
                            <SelectTrigger
                                id="doctor-specialty"
                                className="h-10 w-full"
                            >
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {DOCTOR_SPECIALTIES.map((s) => (
                                    <SelectItem key={s} value={s}>
                                        {t(`doctors.specialties.${s}`)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {errors.specialty && (
                            <p className="text-xs text-red-500">
                                {errors.specialty}
                            </p>
                        )}
                    </div>

                    {/* Login section hint */}
                    <div className="space-y-2">
                        <Separator />
                        <p className="text-xs text-muted-foreground">
                            {t('doctors.loginHint')}
                        </p>
                    </div>

                    {/* Email (optional) */}
                    <div className="space-y-2">
                        <Label htmlFor="doctor-email" className="font-medium">
                            {t('doctors.email')}{' '}
                            <span className="text-xs font-normal text-muted-foreground">
                                ({t('doctors.optional')})
                            </span>
                        </Label>
                        <Input
                            id="doctor-email"
                            type="email"
                            value={form.email}
                            onChange={(e) =>
                                setForm({ ...form, email: e.target.value })
                            }
                            autoComplete="off"
                            dir="ltr"
                            className="h-10 text-left"
                            placeholder="email@example.com"
                        />
                        {errors.email && (
                            <p className="text-xs text-red-500">
                                {errors.email}
                            </p>
                        )}
                    </div>

                    {/* Password (optional) */}
                    <div className="space-y-2">
                        <Label
                            htmlFor="doctor-password"
                            className="font-medium"
                        >
                            {t('doctors.password')}{' '}
                            <span className="text-xs font-normal text-muted-foreground">
                                (
                                {isEditing
                                    ? t('doctors.passwordKeep')
                                    : t('doctors.optional')}
                                )
                            </span>
                        </Label>
                        <Input
                            id="doctor-password"
                            type="password"
                            value={form.password}
                            onChange={(e) =>
                                setForm({ ...form, password: e.target.value })
                            }
                            autoComplete="new-password"
                            dir="ltr"
                            className="h-10 text-left"
                            placeholder="••••••••"
                        />
                        {errors.password && (
                            <p className="text-xs text-red-500">
                                {errors.password}
                            </p>
                        )}
                    </div>

                    <DialogFooter className="gap-2 pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={processing}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                        >
                            {processing && <Spinner className="me-2" />}
                            {t('common.save')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
