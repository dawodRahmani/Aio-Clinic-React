import { useForm } from '@inertiajs/react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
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
import type { PatientConsent } from '../types';

interface ConsentSignDialogProps {
    open: boolean;
    onClose: () => void;
    consent: PatientConsent | null;
}

type SignFormData = {
    patient_id: string;
    consent_template_id: string;
    treatment_plan_id: string;
    patient_name_signed: string;
    witnessed_by: string;
    notes: string;
    record_signature: boolean;
};

/** Quick "sign" flow for a pending consent — records `signed_at`. */
export function ConsentSignDialog({
    open,
    onClose,
    consent,
}: ConsentSignDialogProps) {
    const { t } = useTranslation();

    const form = useForm<SignFormData>({
        patient_id: '',
        consent_template_id: '',
        treatment_plan_id: '',
        patient_name_signed: '',
        witnessed_by: '',
        notes: '',
        record_signature: true,
    });
    const { data, setData } = form;
    const errors = form.errors as Record<string, string | undefined>;

    useEffect(() => {
        if (!open || !consent) {
            return;
        }

        form.clearErrors();
        form.setData({
            patient_id: consent.patient ? String(consent.patient.id) : '',
            consent_template_id: consent.template
                ? String(consent.template.id)
                : '',
            treatment_plan_id: consent.treatment_plan_id
                ? String(consent.treatment_plan_id)
                : '',
            patient_name_signed:
                consent.patient_name_signed ??
                (consent.patient
                    ? `${consent.patient.full_name} ${consent.patient.surname ?? ''}`.trim()
                    : ''),
            witnessed_by: consent.witnessed_by ?? '',
            notes: consent.notes ?? '',
            record_signature: true,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [consent, open]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!consent) {
            return;
        }

        form.patch(`/consent-forms/consents/${consent.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                onClose();
                toast.success(t('consent.sign_success'));
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{t('consent.sign_consent')}</DialogTitle>
                    <DialogDescription>
                        {t('consent.sign_description')}
                        {consent?.patient && (
                            <span className="mt-1 block font-semibold text-foreground">
                                {consent.patient.full_name}{' '}
                                {consent.patient.surname}
                            </span>
                        )}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-2 space-y-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="sign-name" className="font-medium">
                            {t('consent.signed_by')}{' '}
                            <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="sign-name"
                            value={data.patient_name_signed}
                            onChange={(e) =>
                                setData('patient_name_signed', e.target.value)
                            }
                            placeholder={t('consent.signed_by_placeholder')}
                            required
                            className="h-10"
                        />
                        <InputError message={errors.patient_name_signed} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="sign-witness" className="font-medium">
                            {t('consent.witnessed_by')}
                        </Label>
                        <Input
                            id="sign-witness"
                            value={data.witnessed_by}
                            onChange={(e) =>
                                setData('witnessed_by', e.target.value)
                            }
                            placeholder={t('consent.witness_placeholder')}
                            className="h-10"
                        />
                        <InputError message={errors.witnessed_by} />
                    </div>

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
                            disabled={
                                form.processing || !data.patient_name_signed
                            }
                            className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                        >
                            {t('consent.sign')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
