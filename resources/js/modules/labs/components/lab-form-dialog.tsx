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
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toEnglishDigits } from '@/lib/persian-digits';
import type { Laboratory } from '../types';

interface LabFormDialogProps {
    open: boolean;
    onClose: () => void;
    laboratory?: Laboratory | null;
}

type LabFormData = {
    name: string;
    contact_person: string;
    email: string;
    phone: string;
    address: string;
    payment_terms: string;
    discount_percentage: string;
    is_active: boolean;
    notes: string;
};

function defaultFormData(): LabFormData {
    return {
        name: '',
        contact_person: '',
        email: '',
        phone: '',
        address: '',
        payment_terms: '30',
        discount_percentage: '0',
        is_active: true,
        notes: '',
    };
}

function formDataFromLab(lab: Laboratory): LabFormData {
    return {
        name: lab.name,
        contact_person: lab.contact_person ?? '',
        email: lab.email ?? '',
        phone: lab.phone ?? '',
        address: lab.address ?? '',
        payment_terms: String(lab.payment_terms ?? ''),
        discount_percentage: String(lab.discount_percentage ?? ''),
        is_active: lab.is_active,
        notes: lab.notes ?? '',
    };
}

export function LabFormDialog({
    open,
    onClose,
    laboratory,
}: LabFormDialogProps) {
    const { t } = useTranslation();
    const isEditing = !!laboratory;

    const form = useForm<LabFormData>(defaultFormData());
    const { data, setData } = form;
    const errors = form.errors as Record<string, string | undefined>;

    useEffect(() => {
        if (!open) {
            return;
        }

        form.clearErrors();
        form.setData(
            laboratory ? formDataFromLab(laboratory) : defaultFormData(),
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [laboratory, open]);

    const integer = (value: string) =>
        toEnglishDigits(value).replace(/[^0-9]/g, '');
    const decimal = (value: string) =>
        toEnglishDigits(value).replace(/[^0-9.]/g, '');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onClose();
                toast.success(t('lab.saveSuccess'));
            },
        };

        if (isEditing && laboratory) {
            form.patch(`/laboratories/${laboratory.id}`, options);
        } else {
            form.post('/laboratories', options);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="text-lg">
                        {isEditing
                            ? t('lab.editLaboratory')
                            : t('lab.addLaboratory')}
                    </DialogTitle>
                    <DialogDescription>
                        {isEditing
                            ? t('lab.editLaboratoryDesc')
                            : t('lab.addLaboratoryDesc')}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-2 space-y-4">
                    {/* Name */}
                    <div className="space-y-1.5">
                        <Label htmlFor="lab-name" className="font-medium">
                            {t('lab.name')}{' '}
                            <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="lab-name"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            required
                            className="h-10"
                        />
                        <InputError message={errors.name} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {/* Contact person */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="lab-contact"
                                className="font-medium"
                            >
                                {t('lab.contactPerson')}
                            </Label>
                            <Input
                                id="lab-contact"
                                value={data.contact_person}
                                onChange={(e) =>
                                    setData('contact_person', e.target.value)
                                }
                                className="h-10"
                            />
                            <InputError message={errors.contact_person} />
                        </div>

                        {/* Phone */}
                        <div className="space-y-1.5">
                            <Label htmlFor="lab-phone" className="font-medium">
                                {t('lab.phone')}
                            </Label>
                            <Input
                                id="lab-phone"
                                value={data.phone}
                                onChange={(e) =>
                                    setData(
                                        'phone',
                                        toEnglishDigits(e.target.value),
                                    )
                                }
                                dir="ltr"
                                className="h-10 text-left"
                                placeholder="07XXXXXXXX"
                            />
                            <InputError message={errors.phone} />
                        </div>
                    </div>

                    {/* Email */}
                    <div className="space-y-1.5">
                        <Label htmlFor="lab-email" className="font-medium">
                            {t('lab.email')}
                        </Label>
                        <Input
                            id="lab-email"
                            type="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            dir="ltr"
                            className="h-10 text-left"
                        />
                        <InputError message={errors.email} />
                    </div>

                    {/* Address */}
                    <div className="space-y-1.5">
                        <Label htmlFor="lab-address" className="font-medium">
                            {t('lab.address')}
                        </Label>
                        <Textarea
                            id="lab-address"
                            value={data.address}
                            onChange={(e) => setData('address', e.target.value)}
                            rows={2}
                        />
                        <InputError message={errors.address} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {/* Payment terms (days) */}
                        <div className="space-y-1.5">
                            <Label htmlFor="lab-terms" className="font-medium">
                                {t('lab.paymentTerms')}
                            </Label>
                            <Input
                                id="lab-terms"
                                value={data.payment_terms}
                                onChange={(e) =>
                                    setData(
                                        'payment_terms',
                                        integer(e.target.value),
                                    )
                                }
                                inputMode="numeric"
                                dir="ltr"
                                className="h-10 text-left"
                            />
                            <p className="text-xs text-muted-foreground">
                                {t('lab.paymentTermsHint')}
                            </p>
                            <InputError message={errors.payment_terms} />
                        </div>

                        {/* Discount percentage */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="lab-discount"
                                className="font-medium"
                            >
                                {t('lab.discountPercentage')}
                            </Label>
                            <Input
                                id="lab-discount"
                                value={data.discount_percentage}
                                onChange={(e) =>
                                    setData(
                                        'discount_percentage',
                                        decimal(e.target.value),
                                    )
                                }
                                inputMode="decimal"
                                dir="ltr"
                                className="h-10 text-left"
                            />
                            <InputError message={errors.discount_percentage} />
                        </div>
                    </div>

                    {/* Active switch */}
                    <div className="flex items-center gap-3">
                        <Label htmlFor="lab-active" className="cursor-pointer">
                            {t('lab.active')}
                        </Label>
                        <Switch
                            id="lab-active"
                            checked={data.is_active}
                            onCheckedChange={(checked) =>
                                setData('is_active', checked)
                            }
                        />
                        <span className="text-sm text-muted-foreground">
                            {data.is_active
                                ? t('lab.active')
                                : t('lab.inactive')}
                        </span>
                    </div>

                    {/* Notes */}
                    <div className="space-y-1.5">
                        <Label htmlFor="lab-notes" className="font-medium">
                            {t('lab.notes')}
                        </Label>
                        <Textarea
                            id="lab-notes"
                            value={data.notes}
                            onChange={(e) => setData('notes', e.target.value)}
                            rows={3}
                        />
                        <InputError message={errors.notes} />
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
                            disabled={form.processing}
                            className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                        >
                            {t('common.save')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
