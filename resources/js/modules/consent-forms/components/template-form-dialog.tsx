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
import type { ConsentTemplate } from '../types';
import { PROCEDURE_TYPES } from '../types';

interface TemplateFormDialogProps {
    open: boolean;
    onClose: () => void;
    template?: ConsentTemplate | null;
}

/** Sentinel for "general / unspecified" (empty procedure type). */
const UNSPECIFIED = 'unspecified';

type TemplateFormData = {
    name: string;
    procedure_type: string;
    content: string;
    is_active: boolean;
};

function defaultFormData(): TemplateFormData {
    return {
        name: '',
        procedure_type: '',
        content: '',
        is_active: true,
    };
}

function formDataFromTemplate(template: ConsentTemplate): TemplateFormData {
    return {
        name: template.name,
        procedure_type: template.procedure_type ?? '',
        content: template.content,
        is_active: template.is_active,
    };
}

/** Create/edit dialog for a consent-form template. */
export function TemplateFormDialog({
    open,
    onClose,
    template,
}: TemplateFormDialogProps) {
    const { t } = useTranslation();
    const isEditing = !!template;

    const form = useForm<TemplateFormData>(defaultFormData());
    const { data, setData } = form;
    const errors = form.errors as Record<string, string | undefined>;

    useEffect(() => {
        if (!open) {
            return;
        }

        form.clearErrors();
        form.setData(
            template ? formDataFromTemplate(template) : defaultFormData(),
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [template, open]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onClose();
                toast.success(t('consent.template_save_success'));
            },
        };

        if (isEditing && template) {
            form.patch(`/consent-forms/templates/${template.id}`, options);
        } else {
            form.post('/consent-forms/templates', options);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="text-lg">
                        {isEditing
                            ? t('consent.edit_template')
                            : t('consent.new_template')}
                    </DialogTitle>
                    <DialogDescription>
                        {t('consent.template_form_description')}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-2 space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {/* Name */}
                        <div className="space-y-1.5">
                            <Label htmlFor="tpl-name" className="font-medium">
                                {t('consent.template_name')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="tpl-name"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder={t(
                                    'consent.template_name_placeholder',
                                )}
                                required
                                className="h-10"
                            />
                            <InputError message={errors.name} />
                        </div>

                        {/* Procedure type */}
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('consent.procedure_type')}
                            </Label>
                            <Select
                                value={data.procedure_type || UNSPECIFIED}
                                onValueChange={(val) =>
                                    setData(
                                        'procedure_type',
                                        val === UNSPECIFIED ? '' : val,
                                    )
                                }
                            >
                                <SelectTrigger className="h-10 w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={UNSPECIFIED}>
                                        {t('consent.general_unspecified')}
                                    </SelectItem>
                                    {PROCEDURE_TYPES.map((type) => (
                                        <SelectItem key={type} value={type}>
                                            {t(`consent.procedure_${type}`)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.procedure_type} />
                        </div>
                    </div>

                    {/* Content */}
                    <div className="space-y-1.5">
                        <Label htmlFor="tpl-content" className="font-medium">
                            {t('consent.content')}{' '}
                            <span className="text-red-500">*</span>
                        </Label>
                        <Textarea
                            id="tpl-content"
                            value={data.content}
                            onChange={(e) => setData('content', e.target.value)}
                            placeholder={t('consent.content_placeholder')}
                            rows={10}
                            required
                            className="resize-y"
                        />
                        <InputError message={errors.content} />
                    </div>

                    {/* Active switch */}
                    <div className="flex items-center gap-3">
                        <Label
                            htmlFor="tpl-active"
                            className="cursor-pointer font-medium"
                        >
                            {t('consent.active')}
                        </Label>
                        <Switch
                            id="tpl-active"
                            checked={data.is_active}
                            onCheckedChange={(checked) =>
                                setData('is_active', checked)
                            }
                        />
                        <span className="text-sm text-muted-foreground">
                            {data.is_active
                                ? t('consent.active')
                                : t('consent.inactive')}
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
