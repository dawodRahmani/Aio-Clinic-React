import { useForm } from '@inertiajs/react';
import { Plus, Save, X } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type {
    PrescriptionTemplate,
    TemplatePhone,
} from '@/modules/prescriptions/types';
import { ImageUploadField } from './image-upload-field';
import { TemplatePreview } from './template-preview';

interface TemplateDesignerProps {
    template: PrescriptionTemplate;
    paperSizes: string[];
    logoPositions: string[];
    onClose: () => void;
}

type TemplateFormData = {
    label: string;
    paper_size: string;
    show_default_header: boolean;
    show_default_footer: boolean;
    header_text: string;
    clinic_name: string;
    doctor_name: string;
    specialty_lines: string[];
    logo_position: string;
    phones: TemplatePhone[];
    address: string;
    footer_note: string;
    signature_label: string;
    accent_color: string;
    accent_light: string;
    logo: File | null;
    sehat_logo: File | null;
    header_image: File | null;
    footer_image: File | null;
    remove_logo: boolean;
    remove_sehat_logo: boolean;
    remove_header_image: boolean;
    remove_footer_image: boolean;
};

function formDataFromTemplate(
    template: PrescriptionTemplate,
): TemplateFormData {
    return {
        label: template.label,
        paper_size: template.paper_size,
        show_default_header: template.show_default_header,
        show_default_footer: template.show_default_footer,
        header_text: template.header_text ?? '',
        clinic_name: template.clinic_name ?? '',
        doctor_name: template.doctor_name ?? '',
        specialty_lines: template.specialty_lines ?? [],
        logo_position: template.logo_position,
        phones: template.phones ?? [],
        address: template.address ?? '',
        footer_note: template.footer_note ?? '',
        signature_label: template.signature_label ?? '',
        accent_color: template.accent_color,
        accent_light: template.accent_light,
        logo: null,
        sehat_logo: null,
        header_image: null,
        footer_image: null,
        remove_logo: false,
        remove_sehat_logo: false,
        remove_header_image: false,
        remove_footer_image: false,
    };
}

/** Object URL for a freshly picked file, revoked on change/unmount. */
function useObjectUrl(file: File | null): string | null {
    const url = useMemo(
        () => (file ? URL.createObjectURL(file) : null),
        [file],
    );

    useEffect(() => {
        return () => {
            if (url) {
                URL.revokeObjectURL(url);
            }
        };
    }, [url]);

    return url;
}

/**
 * Full prescription-paper designer: basics / header / footer / style tabs
 * with a live paper preview. Saves via multipart POST to the update route.
 */
export function TemplateDesigner({
    template,
    paperSizes,
    logoPositions,
    onClose,
}: TemplateDesignerProps) {
    const { t } = useTranslation();

    const form = useForm<TemplateFormData>(formDataFromTemplate(template));
    const { data, setData } = form;
    const errors = form.errors as Record<string, string | undefined>;

    // Displayed images: freshly picked file > stored URL, unless removed.
    const logoObjectUrl = useObjectUrl(data.logo);
    const sehatObjectUrl = useObjectUrl(data.sehat_logo);
    const headerObjectUrl = useObjectUrl(data.header_image);
    const footerObjectUrl = useObjectUrl(data.footer_image);

    const logoUrl =
        logoObjectUrl ?? (data.remove_logo ? null : template.logo_url);
    const sehatLogoUrl =
        sehatObjectUrl ??
        (data.remove_sehat_logo ? null : template.sehat_logo_url);
    const headerImageUrl =
        headerObjectUrl ??
        (data.remove_header_image ? null : template.header_image_url);
    const footerImageUrl =
        footerObjectUrl ??
        (data.remove_footer_image ? null : template.footer_image_url);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        form.post(`/prescription/templates/${template.id}`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                toast.success(t('templates.saved'));
                setData((prev) => ({
                    ...prev,
                    logo: null,
                    sehat_logo: null,
                    header_image: null,
                    footer_image: null,
                    remove_logo: false,
                    remove_sehat_logo: false,
                    remove_header_image: false,
                    remove_footer_image: false,
                }));
            },
        });
    };

    const updateSpecialtyLine = (index: number, value: string) => {
        setData(
            'specialty_lines',
            data.specialty_lines.map((line, i) => (i === index ? value : line)),
        );
    };

    const updatePhone = (index: number, patch: Partial<TemplatePhone>) => {
        setData(
            'phones',
            data.phones.map((phone, i) =>
                i === index ? { ...phone, ...patch } : phone,
            ),
        );
    };

    return (
        <div className="rounded-xl border border-border/50 bg-card p-5 shadow-sm">
            <div className="mb-4 flex items-start justify-between gap-2">
                <h2 className="text-lg font-bold">
                    {t('templates.editTemplate')}:{' '}
                    <span className="text-emerald-600">{template.label}</span>
                </h2>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onClose}
                    className="text-muted-foreground"
                >
                    <X className="me-1 size-4" />
                    {t('common.close')}
                </Button>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
                {/* ── Form ── */}
                <form
                    onSubmit={handleSubmit}
                    className="space-y-4 lg:col-span-3"
                >
                    <Tabs defaultValue="basics">
                        <TabsList className="w-full sm:w-auto">
                            <TabsTrigger value="basics">
                                {t('templates.tabBasics')}
                            </TabsTrigger>
                            <TabsTrigger value="header">
                                {t('templates.tabHeader')}
                            </TabsTrigger>
                            <TabsTrigger value="footer">
                                {t('templates.tabFooter')}
                            </TabsTrigger>
                            <TabsTrigger value="style">
                                {t('templates.tabStyle')}
                            </TabsTrigger>
                        </TabsList>

                        {/* ── Basics ── */}
                        <TabsContent value="basics" className="mt-4">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="tpl-label"
                                        className="font-medium"
                                    >
                                        {t('templates.label')}{' '}
                                        <span className="text-red-500">*</span>
                                    </Label>
                                    <Input
                                        id="tpl-label"
                                        value={data.label}
                                        onChange={(e) =>
                                            setData('label', e.target.value)
                                        }
                                        required
                                        className="h-10"
                                    />
                                    <InputError message={errors.label} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="font-medium">
                                        {t('templates.paperSize')}
                                    </Label>
                                    <Select
                                        value={data.paper_size}
                                        onValueChange={(val) =>
                                            setData('paper_size', val)
                                        }
                                    >
                                        <SelectTrigger className="h-10 w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {paperSizes.map((size) => (
                                                <SelectItem
                                                    key={size}
                                                    value={size}
                                                >
                                                    {size === 'A4'
                                                        ? 'A4 (210 × 297 mm)'
                                                        : 'A5 (148 × 210 mm)'}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError message={errors.paper_size} />
                                </div>
                            </div>
                        </TabsContent>

                        {/* ── Header ── */}
                        <TabsContent value="header" className="mt-4 space-y-4">
                            <div className="flex items-center gap-3">
                                <Switch
                                    id="tpl-default-header"
                                    checked={data.show_default_header}
                                    onCheckedChange={(checked) =>
                                        setData('show_default_header', checked)
                                    }
                                />
                                <Label
                                    htmlFor="tpl-default-header"
                                    className="cursor-pointer font-medium"
                                >
                                    {t('templates.useDefaultHeader')}
                                </Label>
                            </div>

                            {data.show_default_header ? (
                                <div className="grid grid-cols-1 gap-4 border-s-2 border-emerald-100 ps-4 md:grid-cols-2 dark:border-emerald-900/40">
                                    <div className="space-y-1.5 md:col-span-2">
                                        <Label
                                            htmlFor="tpl-header-text"
                                            className="font-medium"
                                        >
                                            {t('templates.headerText')}
                                        </Label>
                                        <Input
                                            id="tpl-header-text"
                                            value={data.header_text}
                                            onChange={(e) =>
                                                setData(
                                                    'header_text',
                                                    e.target.value,
                                                )
                                            }
                                            dir="rtl"
                                            className="h-10"
                                            placeholder="هوالشافی"
                                        />
                                        <InputError
                                            message={errors.header_text}
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="tpl-clinic-name"
                                            className="font-medium"
                                        >
                                            {t('templates.clinicName')}
                                        </Label>
                                        <Input
                                            id="tpl-clinic-name"
                                            value={data.clinic_name}
                                            onChange={(e) =>
                                                setData(
                                                    'clinic_name',
                                                    e.target.value,
                                                )
                                            }
                                            dir="rtl"
                                            className="h-10"
                                        />
                                        <InputError
                                            message={errors.clinic_name}
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="tpl-doctor-name"
                                            className="font-medium"
                                        >
                                            {t('templates.doctorName')}
                                        </Label>
                                        <Input
                                            id="tpl-doctor-name"
                                            value={data.doctor_name}
                                            onChange={(e) =>
                                                setData(
                                                    'doctor_name',
                                                    e.target.value,
                                                )
                                            }
                                            dir="rtl"
                                            className="h-10"
                                        />
                                        <InputError
                                            message={errors.doctor_name}
                                        />
                                    </div>

                                    {/* Specialty lines */}
                                    <div className="space-y-2 md:col-span-2">
                                        <Label className="font-medium">
                                            {t('templates.specialtyLines')}
                                        </Label>
                                        {data.specialty_lines.map(
                                            (line, index) => (
                                                <div
                                                    key={index}
                                                    className="flex items-center gap-2"
                                                >
                                                    <Input
                                                        value={line}
                                                        onChange={(e) =>
                                                            updateSpecialtyLine(
                                                                index,
                                                                e.target.value,
                                                            )
                                                        }
                                                        dir="rtl"
                                                        className="h-10"
                                                    />
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            setData(
                                                                'specialty_lines',
                                                                data.specialty_lines.filter(
                                                                    (_, i) =>
                                                                        i !==
                                                                        index,
                                                                ),
                                                            )
                                                        }
                                                        className="h-8 w-8 shrink-0 p-0 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                                                        aria-label={t(
                                                            'common.delete',
                                                        )}
                                                    >
                                                        <X className="size-4" />
                                                    </Button>
                                                </div>
                                            ),
                                        )}
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                setData('specialty_lines', [
                                                    ...data.specialty_lines,
                                                    '',
                                                ])
                                            }
                                        >
                                            <Plus className="me-1 size-4" />
                                            {t('templates.addLine')}
                                        </Button>
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label className="font-medium">
                                            {t('templates.logoPosition')}
                                        </Label>
                                        <Select
                                            value={data.logo_position}
                                            onValueChange={(val) =>
                                                setData('logo_position', val)
                                            }
                                        >
                                            <SelectTrigger className="h-10 w-full">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {logoPositions.map((pos) => (
                                                    <SelectItem
                                                        key={pos}
                                                        value={pos}
                                                    >
                                                        {t(
                                                            `templates.logoPos.${pos}`,
                                                        )}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <InputError
                                            message={errors.logo_position}
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:col-span-2">
                                        <ImageUploadField
                                            label={t('templates.clinicLogo')}
                                            displayUrl={logoUrl}
                                            onFileChange={(file) =>
                                                setData((prev) => ({
                                                    ...prev,
                                                    logo: file,
                                                    remove_logo: false,
                                                }))
                                            }
                                            onRemove={() =>
                                                setData((prev) => ({
                                                    ...prev,
                                                    logo: null,
                                                    remove_logo: true,
                                                }))
                                            }
                                            error={errors.logo}
                                        />
                                        <ImageUploadField
                                            label={t('templates.sehatLogo')}
                                            displayUrl={sehatLogoUrl}
                                            onFileChange={(file) =>
                                                setData((prev) => ({
                                                    ...prev,
                                                    sehat_logo: file,
                                                    remove_sehat_logo: false,
                                                }))
                                            }
                                            onRemove={() =>
                                                setData((prev) => ({
                                                    ...prev,
                                                    sehat_logo: null,
                                                    remove_sehat_logo: true,
                                                }))
                                            }
                                            error={errors.sehat_logo}
                                        />
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-2 border-s-2 border-amber-100 ps-4 dark:border-amber-900/40">
                                    <p className="text-sm text-muted-foreground">
                                        {t('templates.customHeaderHelp')}
                                    </p>
                                    <ImageUploadField
                                        label={t('templates.headerImage')}
                                        displayUrl={headerImageUrl}
                                        onFileChange={(file) =>
                                            setData((prev) => ({
                                                ...prev,
                                                header_image: file,
                                                remove_header_image: false,
                                            }))
                                        }
                                        onRemove={() =>
                                            setData((prev) => ({
                                                ...prev,
                                                header_image: null,
                                                remove_header_image: true,
                                            }))
                                        }
                                        error={errors.header_image}
                                        wide
                                    />
                                </div>
                            )}
                        </TabsContent>

                        {/* ── Footer ── */}
                        <TabsContent value="footer" className="mt-4 space-y-4">
                            <div className="flex items-center gap-3">
                                <Switch
                                    id="tpl-default-footer"
                                    checked={data.show_default_footer}
                                    onCheckedChange={(checked) =>
                                        setData('show_default_footer', checked)
                                    }
                                />
                                <Label
                                    htmlFor="tpl-default-footer"
                                    className="cursor-pointer font-medium"
                                >
                                    {t('templates.useDefaultFooter')}
                                </Label>
                            </div>

                            {data.show_default_footer ? (
                                <div className="grid grid-cols-1 gap-4 border-s-2 border-emerald-100 ps-4 md:grid-cols-2 dark:border-emerald-900/40">
                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="tpl-signature"
                                            className="font-medium"
                                        >
                                            {t('templates.signatureLabel')}
                                        </Label>
                                        <Input
                                            id="tpl-signature"
                                            value={data.signature_label}
                                            onChange={(e) =>
                                                setData(
                                                    'signature_label',
                                                    e.target.value,
                                                )
                                            }
                                            dir="rtl"
                                            className="h-10"
                                            placeholder="امضاء داکتر:"
                                        />
                                        <InputError
                                            message={errors.signature_label}
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="tpl-address"
                                            className="font-medium"
                                        >
                                            {t('templates.address')}
                                        </Label>
                                        <Input
                                            id="tpl-address"
                                            value={data.address}
                                            onChange={(e) =>
                                                setData(
                                                    'address',
                                                    e.target.value,
                                                )
                                            }
                                            dir="rtl"
                                            className="h-10"
                                        />
                                        <InputError message={errors.address} />
                                    </div>

                                    {/* Phones */}
                                    <div className="space-y-2 md:col-span-2">
                                        <Label className="font-medium">
                                            {t('templates.phones')}
                                        </Label>
                                        {data.phones.map((phone, index) => (
                                            <div
                                                key={index}
                                                className="flex items-center gap-2"
                                            >
                                                <Input
                                                    value={phone.number}
                                                    onChange={(e) =>
                                                        updatePhone(index, {
                                                            number: e.target
                                                                .value,
                                                        })
                                                    }
                                                    dir="ltr"
                                                    className="h-10 flex-1 text-left"
                                                    placeholder="07XXXXXXXX"
                                                />
                                                <Select
                                                    value={phone.type}
                                                    onValueChange={(val) =>
                                                        updatePhone(index, {
                                                            type: val as TemplatePhone['type'],
                                                        })
                                                    }
                                                >
                                                    <SelectTrigger className="h-10 w-36">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="phone">
                                                            {t(
                                                                'templates.phoneTypePhone',
                                                            )}
                                                        </SelectItem>
                                                        <SelectItem value="whatsapp">
                                                            {t(
                                                                'templates.phoneTypeWhatsapp',
                                                            )}
                                                        </SelectItem>
                                                        <SelectItem value="both">
                                                            {t(
                                                                'templates.phoneTypeBoth',
                                                            )}
                                                        </SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        setData(
                                                            'phones',
                                                            data.phones.filter(
                                                                (_, i) =>
                                                                    i !== index,
                                                            ),
                                                        )
                                                    }
                                                    className="h-8 w-8 shrink-0 p-0 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                                                    aria-label={t(
                                                        'common.delete',
                                                    )}
                                                >
                                                    <X className="size-4" />
                                                </Button>
                                            </div>
                                        ))}
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                setData('phones', [
                                                    ...data.phones,
                                                    {
                                                        number: '',
                                                        type: 'phone',
                                                    },
                                                ])
                                            }
                                        >
                                            <Plus className="me-1 size-4" />
                                            {t('templates.addPhone')}
                                        </Button>
                                    </div>

                                    <div className="space-y-1.5 md:col-span-2">
                                        <Label
                                            htmlFor="tpl-footer-note"
                                            className="font-medium"
                                        >
                                            {t('templates.footerNote')}
                                        </Label>
                                        <Input
                                            id="tpl-footer-note"
                                            value={data.footer_note}
                                            onChange={(e) =>
                                                setData(
                                                    'footer_note',
                                                    e.target.value,
                                                )
                                            }
                                            dir="rtl"
                                            className="h-10"
                                        />
                                        <InputError
                                            message={errors.footer_note}
                                        />
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-2 border-s-2 border-amber-100 ps-4 dark:border-amber-900/40">
                                    <p className="text-sm text-muted-foreground">
                                        {t('templates.customFooterHelp')}
                                    </p>
                                    <ImageUploadField
                                        label={t('templates.footerImage')}
                                        displayUrl={footerImageUrl}
                                        onFileChange={(file) =>
                                            setData((prev) => ({
                                                ...prev,
                                                footer_image: file,
                                                remove_footer_image: false,
                                            }))
                                        }
                                        onRemove={() =>
                                            setData((prev) => ({
                                                ...prev,
                                                footer_image: null,
                                                remove_footer_image: true,
                                            }))
                                        }
                                        error={errors.footer_image}
                                        wide
                                    />
                                </div>
                            )}
                        </TabsContent>

                        {/* ── Style ── */}
                        <TabsContent value="style" className="mt-4">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="tpl-accent"
                                        className="font-medium"
                                    >
                                        {t('templates.accentColor')}
                                    </Label>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="color"
                                            value={data.accent_color}
                                            onChange={(e) =>
                                                setData(
                                                    'accent_color',
                                                    e.target.value,
                                                )
                                            }
                                            className="h-10 w-12 cursor-pointer rounded-md border border-input bg-transparent p-1"
                                            aria-label={t(
                                                'templates.accentColor',
                                            )}
                                        />
                                        <Input
                                            id="tpl-accent"
                                            value={data.accent_color}
                                            onChange={(e) =>
                                                setData(
                                                    'accent_color',
                                                    e.target.value,
                                                )
                                            }
                                            dir="ltr"
                                            className="h-10 flex-1 text-left"
                                        />
                                    </div>
                                    <InputError message={errors.accent_color} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="tpl-accent-light"
                                        className="font-medium"
                                    >
                                        {t('templates.accentLight')}
                                    </Label>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="color"
                                            value={data.accent_light}
                                            onChange={(e) =>
                                                setData(
                                                    'accent_light',
                                                    e.target.value,
                                                )
                                            }
                                            className="h-10 w-12 cursor-pointer rounded-md border border-input bg-transparent p-1"
                                            aria-label={t(
                                                'templates.accentLight',
                                            )}
                                        />
                                        <Input
                                            id="tpl-accent-light"
                                            value={data.accent_light}
                                            onChange={(e) =>
                                                setData(
                                                    'accent_light',
                                                    e.target.value,
                                                )
                                            }
                                            dir="ltr"
                                            className="h-10 flex-1 text-left"
                                        />
                                    </div>
                                    <InputError message={errors.accent_light} />
                                </div>
                            </div>
                        </TabsContent>
                    </Tabs>

                    <div className="flex justify-end gap-2 border-t border-border/60 pt-4">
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
                            <Save className="me-2 size-4" />
                            {t('templates.saveTemplate')}
                        </Button>
                    </div>
                </form>

                {/* ── Live preview ── */}
                <div className="lg:col-span-2">
                    <div className="lg:sticky lg:top-4">
                        <TemplatePreview
                            values={data}
                            logoUrl={logoUrl}
                            sehatLogoUrl={sehatLogoUrl}
                            headerImageUrl={headerImageUrl}
                            footerImageUrl={footerImageUrl}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
