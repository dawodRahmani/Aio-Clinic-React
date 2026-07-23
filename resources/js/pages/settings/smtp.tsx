import { Head, useForm, usePage } from '@inertiajs/react';
import { CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Heading from '@/components/heading';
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
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import type { SmtpSettings } from '@/modules/appointments/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    smtp: SmtpSettings;
}

/** Select sentinel — the backend expects `null` for "no encryption". */
const NO_ENCRYPTION = 'none';

export default function SmtpSettingsPage() {
    const { t } = useTranslation();
    const { smtp } = usePage<Props>().props;

    const form = useForm({
        smtp_host: smtp.smtp_host ?? '',
        smtp_port: smtp.smtp_port != null ? String(smtp.smtp_port) : '',
        smtp_username: smtp.smtp_username ?? '',
        smtp_password: smtp.smtp_password ?? '',
        smtp_encryption: smtp.smtp_encryption ?? NO_ENCRYPTION,
        smtp_from_address: smtp.smtp_from_address ?? '',
        smtp_from_name: smtp.smtp_from_name ?? '',
        mail_enabled: smtp.mail_enabled,
    });
    const { data, setData, errors, processing, recentlySuccessful } = form;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('settings.title'), href: '/settings/profile' },
        { title: t('settings.smtp.nav'), href: '/settings/smtp' },
    ];

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((formData) => ({
            ...formData,
            smtp_encryption:
                formData.smtp_encryption === NO_ENCRYPTION
                    ? null
                    : formData.smtp_encryption,
        }));
        form.post('/settings/smtp', { preserveScroll: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('settings.smtp.title')} />
            <h1 className="sr-only">{t('settings.smtp.title')}</h1>

            <SettingsLayout>
                <div className="space-y-6">
                    <Heading
                        variant="small"
                        title={t('settings.smtp.title')}
                        description={t('settings.smtp.description')}
                    />

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {/* Enable switch */}
                        <div className="flex items-center justify-between gap-4 rounded-xl border border-border/60 bg-card p-4">
                            <div className="space-y-0.5">
                                <Label
                                    htmlFor="smtp-enabled"
                                    className="font-medium"
                                >
                                    {t('settings.smtp.enable')}
                                </Label>
                                <p className="text-sm text-muted-foreground">
                                    {t('settings.smtp.enable_desc')}
                                </p>
                            </div>
                            <Switch
                                id="smtp-enabled"
                                checked={data.mail_enabled}
                                onCheckedChange={(checked) =>
                                    setData('mail_enabled', checked)
                                }
                            />
                        </div>
                        <InputError message={errors.mail_enabled} />

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            {/* Host */}
                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="smtp-host"
                                    className="font-medium"
                                >
                                    {t('settings.smtp.host')}
                                </Label>
                                <Input
                                    id="smtp-host"
                                    value={data.smtp_host}
                                    onChange={(e) =>
                                        setData('smtp_host', e.target.value)
                                    }
                                    dir="ltr"
                                    className="h-10 text-left"
                                    placeholder="smtp.gmail.com"
                                />
                                <InputError message={errors.smtp_host} />
                            </div>

                            {/* Port */}
                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="smtp-port"
                                    className="font-medium"
                                >
                                    {t('settings.smtp.port')}
                                </Label>
                                <Input
                                    id="smtp-port"
                                    type="number"
                                    min={1}
                                    max={65535}
                                    value={data.smtp_port}
                                    onChange={(e) =>
                                        setData('smtp_port', e.target.value)
                                    }
                                    dir="ltr"
                                    className="h-10 text-left"
                                    placeholder="587"
                                />
                                <InputError message={errors.smtp_port} />
                            </div>
                        </div>

                        {/* Username */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="smtp-username"
                                className="font-medium"
                            >
                                {t('settings.smtp.username')}
                            </Label>
                            <Input
                                id="smtp-username"
                                value={data.smtp_username}
                                onChange={(e) =>
                                    setData('smtp_username', e.target.value)
                                }
                                dir="ltr"
                                autoComplete="off"
                                className="h-10 text-left"
                            />
                            <InputError message={errors.smtp_username} />
                        </div>

                        {/* Password */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="smtp-password"
                                className="font-medium"
                            >
                                {t('settings.smtp.password')}
                            </Label>
                            <Input
                                id="smtp-password"
                                type="password"
                                value={data.smtp_password}
                                onChange={(e) =>
                                    setData('smtp_password', e.target.value)
                                }
                                dir="ltr"
                                autoComplete="new-password"
                                className="h-10 text-left"
                            />
                            <InputError message={errors.smtp_password} />
                        </div>

                        {/* Encryption */}
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('settings.smtp.encryption')}
                            </Label>
                            <Select
                                value={data.smtp_encryption}
                                onValueChange={(val) =>
                                    setData(
                                        'smtp_encryption',
                                        val as 'tls' | 'ssl' | typeof NO_ENCRYPTION,
                                    )
                                }
                            >
                                <SelectTrigger className="h-10 w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="tls">
                                        {t('settings.smtp.encryption_tls')}
                                    </SelectItem>
                                    <SelectItem value="ssl">
                                        {t('settings.smtp.encryption_ssl')}
                                    </SelectItem>
                                    <SelectItem value={NO_ENCRYPTION}>
                                        {t('settings.smtp.encryption_none')}
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            <InputError message={errors.smtp_encryption} />
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            {/* From address */}
                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="smtp-from-address"
                                    className="font-medium"
                                >
                                    {t('settings.smtp.from_address')}
                                </Label>
                                <Input
                                    id="smtp-from-address"
                                    type="email"
                                    value={data.smtp_from_address}
                                    onChange={(e) =>
                                        setData(
                                            'smtp_from_address',
                                            e.target.value,
                                        )
                                    }
                                    dir="ltr"
                                    className="h-10 text-left"
                                    placeholder="clinic@example.com"
                                />
                                <InputError
                                    message={errors.smtp_from_address}
                                />
                            </div>

                            {/* From name */}
                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="smtp-from-name"
                                    className="font-medium"
                                >
                                    {t('settings.smtp.from_name')}
                                </Label>
                                <Input
                                    id="smtp-from-name"
                                    value={data.smtp_from_name}
                                    onChange={(e) =>
                                        setData(
                                            'smtp_from_name',
                                            e.target.value,
                                        )
                                    }
                                    className="h-10"
                                />
                                <InputError message={errors.smtp_from_name} />
                            </div>
                        </div>

                        {/* Save */}
                        <div className="flex items-center gap-3 pt-2">
                            <Button
                                type="submit"
                                disabled={processing}
                                className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                            >
                                {t('common.save')}
                            </Button>
                            {recentlySuccessful && (
                                <span className="flex items-center gap-1.5 text-sm text-emerald-600">
                                    <CheckCircle2 className="size-4" />
                                    {t('settings.smtp.saved')}
                                </span>
                            )}
                        </div>
                    </form>
                </div>
            </SettingsLayout>
        </AppLayout>
    );
}
