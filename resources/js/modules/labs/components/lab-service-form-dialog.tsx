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
import type { LabService } from '../types';

interface LabServiceFormDialogProps {
    open: boolean;
    onClose: () => void;
    laboratoryId: number;
    service?: LabService | null;
}

type LabServiceFormData = {
    service_name: string;
    service_code: string;
    description: string;
    unit_price: string;
    estimated_days: string;
    is_active: boolean;
};

function defaultFormData(): LabServiceFormData {
    return {
        service_name: '',
        service_code: '',
        description: '',
        unit_price: '0',
        estimated_days: '7',
        is_active: true,
    };
}

function formDataFromService(service: LabService): LabServiceFormData {
    return {
        service_name: service.service_name,
        service_code: service.service_code ?? '',
        description: service.description ?? '',
        unit_price: String(service.unit_price ?? ''),
        estimated_days: String(service.estimated_days ?? ''),
        is_active: service.is_active,
    };
}

export function LabServiceFormDialog({
    open,
    onClose,
    laboratoryId,
    service,
}: LabServiceFormDialogProps) {
    const { t } = useTranslation();
    const isEditing = !!service;

    const form = useForm<LabServiceFormData>(defaultFormData());
    const { data, setData } = form;
    const errors = form.errors as Record<string, string | undefined>;

    useEffect(() => {
        if (!open) {
            return;
        }

        form.clearErrors();
        form.setData(
            service ? formDataFromService(service) : defaultFormData(),
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [service, open]);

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

        if (isEditing && service) {
            form.patch(
                `/laboratories/${laboratoryId}/services/${service.id}`,
                options,
            );
        } else {
            form.post(`/laboratories/${laboratoryId}/services`, options);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="text-lg">
                        {isEditing
                            ? t('lab.editService')
                            : t('lab.addService')}
                    </DialogTitle>
                    <DialogDescription>
                        {isEditing
                            ? t('lab.editServiceDesc')
                            : t('lab.addServiceDesc')}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-2 space-y-4">
                    {/* Service name */}
                    <div className="space-y-1.5">
                        <Label htmlFor="svc-name" className="font-medium">
                            {t('lab.serviceName')}{' '}
                            <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="svc-name"
                            value={data.service_name}
                            onChange={(e) =>
                                setData('service_name', e.target.value)
                            }
                            required
                            className="h-10"
                        />
                        <InputError message={errors.service_name} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {/* Service code */}
                        <div className="space-y-1.5">
                            <Label htmlFor="svc-code" className="font-medium">
                                {t('lab.serviceCode')}
                            </Label>
                            <Input
                                id="svc-code"
                                value={data.service_code}
                                onChange={(e) =>
                                    setData('service_code', e.target.value)
                                }
                                dir="ltr"
                                className="h-10 text-left"
                            />
                            <InputError message={errors.service_code} />
                        </div>

                        {/* Unit price */}
                        <div className="space-y-1.5">
                            <Label htmlFor="svc-price" className="font-medium">
                                {t('lab.unitPrice')}
                            </Label>
                            <Input
                                id="svc-price"
                                value={data.unit_price}
                                onChange={(e) =>
                                    setData(
                                        'unit_price',
                                        decimal(e.target.value),
                                    )
                                }
                                inputMode="decimal"
                                dir="ltr"
                                className="h-10 text-left"
                            />
                            <InputError message={errors.unit_price} />
                        </div>
                    </div>

                    {/* Estimated days */}
                    <div className="space-y-1.5">
                        <Label htmlFor="svc-days" className="font-medium">
                            {t('lab.estimatedDays')}
                        </Label>
                        <Input
                            id="svc-days"
                            value={data.estimated_days}
                            onChange={(e) =>
                                setData('estimated_days', integer(e.target.value))
                            }
                            inputMode="numeric"
                            dir="ltr"
                            className="h-10 text-left"
                        />
                        <InputError message={errors.estimated_days} />
                    </div>

                    {/* Description */}
                    <div className="space-y-1.5">
                        <Label htmlFor="svc-desc" className="font-medium">
                            {t('lab.description')}
                        </Label>
                        <Textarea
                            id="svc-desc"
                            value={data.description}
                            onChange={(e) =>
                                setData('description', e.target.value)
                            }
                            rows={3}
                        />
                        <InputError message={errors.description} />
                    </div>

                    {/* Active switch */}
                    <div className="flex items-center gap-3">
                        <Label htmlFor="svc-active" className="cursor-pointer">
                            {t('lab.active')}
                        </Label>
                        <Switch
                            id="svc-active"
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
