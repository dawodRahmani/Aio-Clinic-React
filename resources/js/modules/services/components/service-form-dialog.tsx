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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toEnglishDigits } from '@/lib/persian-digits';
import type { Service, ServiceScope } from '../types';

interface ServiceFormDialogProps {
    open: boolean;
    onClose: () => void;
    service?: Service | null;
}

type ServiceFormData = {
    code: string;
    name: string;
    scope: ServiceScope;
    description: string;
    base_price: string;
    is_active: boolean;
};

function defaultFormData(): ServiceFormData {
    return {
        code: '',
        name: '',
        scope: 'specific',
        description: '',
        base_price: '0',
        is_active: true,
    };
}

function formDataFromService(service: Service): ServiceFormData {
    return {
        code: service.code,
        name: service.name,
        scope: service.scope ?? 'specific',
        description: service.description ?? '',
        base_price: String(service.base_price ?? ''),
        is_active: service.is_active,
    };
}

/** Create/edit dialog for the services catalog (DCMIS Admin\Services parity). */
export function ServiceFormDialog({
    open,
    onClose,
    service,
}: ServiceFormDialogProps) {
    const { t } = useTranslation();
    const isEditing = !!service;

    const form = useForm<ServiceFormData>(defaultFormData());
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

    const decimal = (value: string) =>
        toEnglishDigits(value).replace(/[^0-9.]/g, '');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onClose();
                toast.success(t('service.save_success'));
            },
        };

        if (isEditing && service) {
            form.patch(`/services/${service.id}`, options);
        } else {
            form.post('/services', options);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="text-lg">
                        {isEditing
                            ? t('service.edit_service')
                            : t('service.create_service')}
                    </DialogTitle>
                    <DialogDescription>
                        {t('service.form_description')}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-2 space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {/* Code */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="service-code"
                                className="font-medium"
                            >
                                {t('service.code')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="service-code"
                                value={data.code}
                                onChange={(e) =>
                                    setData('code', e.target.value)
                                }
                                required
                                dir="ltr"
                                className="h-10 text-left"
                            />
                            <InputError message={errors.code} />
                        </div>

                        {/* Base price */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="service-price"
                                className="font-medium"
                            >
                                {t('service.base_price')} (
                                {t('common.currency')}){' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="service-price"
                                value={data.base_price}
                                onChange={(e) =>
                                    setData(
                                        'base_price',
                                        decimal(e.target.value),
                                    )
                                }
                                inputMode="decimal"
                                dir="ltr"
                                className="h-10 text-left"
                            />
                            <InputError message={errors.base_price} />
                        </div>
                    </div>

                    {/* Name */}
                    <div className="space-y-1.5">
                        <Label htmlFor="service-name" className="font-medium">
                            {t('service.name')}{' '}
                            <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="service-name"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            required
                            className="h-10"
                        />
                        <InputError message={errors.name} />
                    </div>

                    {/* Scope — tooth-specific vs whole-mouth/general */}
                    <div className="space-y-1.5">
                        <Label className="font-medium">
                            {t('service.scope')}{' '}
                            <span className="text-red-500">*</span>
                        </Label>
                        <Select
                            value={data.scope}
                            onValueChange={(v) =>
                                setData('scope', v as ServiceScope)
                            }
                        >
                            <SelectTrigger className="h-10 w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="specific">
                                    {t('service.scope_specific')}
                                </SelectItem>
                                <SelectItem value="general">
                                    {t('service.scope_general')}
                                </SelectItem>
                            </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                            {t('service.scope_hint')}
                        </p>
                        <InputError message={errors.scope} />
                    </div>

                    {/* Description */}
                    <div className="space-y-1.5">
                        <Label htmlFor="service-desc" className="font-medium">
                            {t('service.description')}
                        </Label>
                        <Textarea
                            id="service-desc"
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
                        <Label
                            htmlFor="service-active"
                            className="cursor-pointer"
                        >
                            {t('service.active')}
                        </Label>
                        <Switch
                            id="service-active"
                            checked={data.is_active}
                            onCheckedChange={(checked) =>
                                setData('is_active', checked)
                            }
                        />
                        <span className="text-sm text-muted-foreground">
                            {data.is_active
                                ? t('service.active')
                                : t('service.inactive')}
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
