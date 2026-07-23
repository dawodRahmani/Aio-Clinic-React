import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Archive,
    Bug,
    CalendarDays,
    CheckCircle2,
    Clock,
    Code2,
    Database,
    FileText,
    Globe,
    ImagePlus,
    Image as ImageIcon,
    Languages,
    Link2,
    Link2Off,
    Rocket,
    Server,
    Trash2,
    Wrench,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import Heading from '@/components/heading';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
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
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

// ── Types (contract with ClinicController@edit) ──────────────────────────────

type CalendarType = 'shamsi' | 'AD';

interface ClinicData {
    clinic_name: string | null;
    clinic_address: string | null;
    phone_number: string | null;
    email: string | null;
    calendar_type: CalendarType;
}

interface StorageStats {
    error?: string;
    total_size?: string;
    total_files?: number;
    logos_size?: string;
    logos_count?: number;
    patient_files_size?: string;
    patient_files_count?: number;
    backups_size?: string;
    backups_count?: number;
    storage_link_exists?: boolean;
}

interface SystemInfo {
    error?: string;
    php_version?: string;
    laravel_version?: string;
    environment?: string;
    debug_mode?: boolean;
    timezone?: string;
    locale?: string;
    maintenance_mode?: boolean;
}

interface Props extends Record<string, unknown> {
    logoUrl: string | null;
    clinic: ClinicData;
    storageStats: StorageStats;
    systemInfo: SystemInfo;
}

// ── Small tile used by storage & system-info cards ───────────────────────────

interface InfoTileProps {
    icon: React.ElementType;
    iconClass: string;
    label: string;
    value: string;
    sub?: string;
}

function InfoTile({ icon: Icon, iconClass, label, value, sub }: InfoTileProps) {
    return (
        <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3">
            <div className={cn('shrink-0 rounded-md p-2', iconClass)}>
                <Icon className="size-4" />
            </div>
            <div className="min-w-0">
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    {label}
                </p>
                <p className="mt-0.5 truncate text-sm font-semibold" dir="ltr">
                    {value}
                </p>
                {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
            </div>
        </div>
    );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function ClinicSettings() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { logoUrl, clinic, storageStats, systemInfo } =
        usePage<Props>().props;

    // ── Clinic settings form ─────────────────────────────────────────
    const { data, setData, patch, processing, errors } = useForm({
        clinic_name: clinic.clinic_name ?? '',
        clinic_address: clinic.clinic_address ?? '',
        phone_number: clinic.phone_number ?? '',
        email: clinic.email ?? '',
        calendar_type: clinic.calendar_type ?? 'shamsi',
    });

    function handleSave(e: React.FormEvent) {
        e.preventDefault();
        patch('/settings/clinic', {
            preserveScroll: true,
            onSuccess: () => toast.success(t('settings.saved')),
        });
    }

    // ── Logo upload state (existing behavior, kept) ──────────────────
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [preview, setPreview] = useState<string | null>(logoUrl ?? null);
    const [uploading, setUploading] = useState(false);
    const [logoSaved, setLogoSaved] = useState(false);

    function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];

        if (!file) {
            return;
        }

        // Show local preview immediately
        const reader = new FileReader();
        reader.onload = (ev) => setPreview(ev.target?.result as string);
        reader.readAsDataURL(file);

        // Upload to backend
        setUploading(true);
        const formData = new FormData();
        formData.append('logo', file);

        router.post('/settings/logo', formData, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setLogoSaved(true);
                setUploading(false);
                setTimeout(() => setLogoSaved(false), 3000);
            },
            onError: () => setUploading(false),
        });
    }

    function handleRemoveLogo() {
        router.delete('/settings/logo', {
            preserveScroll: true,
            onSuccess: () => {
                setPreview(null);

                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
            },
        });
    }

    // ── Storage link actions (setting.edit only, confirm-guarded) ────
    const [confirmAction, setConfirmAction] = useState<
        'create' | 'delete' | null
    >(null);
    const [storageBusy, setStorageBusy] = useState(false);

    function runStorageAction() {
        const action = confirmAction;
        setConfirmAction(null);

        if (!action) {
            return;
        }

        setStorageBusy(true);
        const options = {
            preserveScroll: true,
            onFinish: () => setStorageBusy(false),
            onSuccess: () =>
                toast.success(
                    action === 'create'
                        ? t('settings.storageLinkCreated')
                        : t('settings.storageLinkDeleted'),
                ),
            onError: () => toast.error(t('settings.storageError')),
        };

        if (action === 'create') {
            router.post('/settings/storage-link', {}, options);
        } else {
            router.delete('/settings/storage-link', options);
        }
    }

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('settings.title'), href: '/settings/profile' },
        { title: t('settings.clinic'), href: '/settings/clinic' },
    ];

    const storageTiles: InfoTileProps[] = [
        {
            icon: Server,
            iconClass:
                'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400',
            label: t('settings.totalStorage'),
            value: storageStats.total_size ?? '0 B',
            sub: `${storageStats.total_files ?? 0} ${t('settings.files')}`,
        },
        {
            icon: ImageIcon,
            iconClass:
                'bg-purple-100 text-purple-600 dark:bg-purple-900/40 dark:text-purple-400',
            label: t('settings.logos'),
            value: storageStats.logos_size ?? '0 B',
            sub: `${storageStats.logos_count ?? 0} ${t('settings.files')}`,
        },
        {
            icon: FileText,
            iconClass:
                'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400',
            label: t('settings.patientFiles'),
            value: storageStats.patient_files_size ?? '0 B',
            sub: `${storageStats.patient_files_count ?? 0} ${t('settings.files')}`,
        },
        {
            icon: Archive,
            iconClass:
                'bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-400',
            label: t('settings.backups'),
            value: storageStats.backups_size ?? '0 B',
            sub: `${storageStats.backups_count ?? 0} ${t('settings.files')}`,
        },
    ];

    const systemTiles: InfoTileProps[] = [
        {
            icon: Code2,
            iconClass:
                'bg-sky-100 text-sky-600 dark:bg-sky-900/40 dark:text-sky-400',
            label: t('settings.phpVersion'),
            value: systemInfo.php_version ?? '—',
        },
        {
            icon: Rocket,
            iconClass:
                'bg-rose-100 text-rose-600 dark:bg-rose-900/40 dark:text-rose-400',
            label: t('settings.laravelVersion'),
            value: systemInfo.laravel_version ?? '—',
        },
        {
            icon: Database,
            iconClass:
                'bg-violet-100 text-violet-600 dark:bg-violet-900/40 dark:text-violet-400',
            label: t('settings.environment'),
            value: systemInfo.environment ?? '—',
        },
        {
            icon: Bug,
            iconClass:
                'bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-400',
            label: t('settings.debugMode'),
            value: systemInfo.debug_mode
                ? t('settings.enabled')
                : t('settings.disabled'),
        },
        {
            icon: Clock,
            iconClass:
                'bg-teal-100 text-teal-600 dark:bg-teal-900/40 dark:text-teal-400',
            label: t('settings.timezone'),
            value: systemInfo.timezone ?? '—',
        },
        {
            icon: Languages,
            iconClass:
                'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-400',
            label: t('settings.locale'),
            value: systemInfo.locale ?? '—',
        },
        {
            icon: Wrench,
            iconClass:
                'bg-slate-100 text-slate-600 dark:bg-slate-800/60 dark:text-slate-400',
            label: t('settings.maintenanceMode'),
            value: systemInfo.maintenance_mode
                ? t('settings.enabled')
                : t('settings.disabled'),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('settings.clinic')} />
            <h1 className="sr-only">{t('settings.clinic')}</h1>

            <SettingsLayout>
                {/* ── Logo Upload ──────────────────────────────────── */}
                <div className="space-y-6">
                    <Heading
                        variant="small"
                        title={t('settings.logoUpload')}
                        description={t('settings.logoUploadDesc')}
                    />

                    <div className="flex items-start gap-6">
                        {/* Preview box */}
                        <div
                            className="flex h-24 w-24 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-muted-foreground/30 bg-muted/30 transition-colors hover:border-primary/50"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            {preview ? (
                                <img
                                    src={preview}
                                    alt={t('settings.clinicLogo')}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <ImagePlus className="h-8 w-8 text-muted-foreground/50" />
                            )}
                        </div>

                        <div className="flex flex-col gap-2">
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className="hidden"
                                onChange={handleFileChange}
                            />
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={uploading}
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <ImagePlus className="me-2 h-4 w-4" />
                                {preview
                                    ? t('settings.logoChange')
                                    : t('settings.logoUpload')}
                            </Button>

                            {preview && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="text-destructive hover:text-destructive"
                                    onClick={handleRemoveLogo}
                                >
                                    <Trash2 className="me-2 h-4 w-4" />
                                    {t('settings.logoRemove')}
                                </Button>
                            )}

                            {logoSaved && (
                                <span className="flex items-center gap-1.5 text-sm text-emerald-600">
                                    <CheckCircle2 className="size-4" />
                                    {t('settings.logoUploaded')}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <Separator />

                {/* ── Clinic Settings form ─────────────────────────── */}
                <form onSubmit={handleSave} className="space-y-6">
                    <Heading
                        variant="small"
                        title={t('settings.clinicSettings')}
                        description={t('settings.clinicSettingsDesc')}
                    />

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label
                                htmlFor="clinic-name"
                                className="font-medium"
                            >
                                {t('settings.clinicName')}
                            </Label>
                            <Input
                                id="clinic-name"
                                value={data.clinic_name}
                                onChange={(e) =>
                                    setData('clinic_name', e.target.value)
                                }
                                className="h-10"
                            />
                            {errors.clinic_name && (
                                <p className="text-sm text-destructive">
                                    {errors.clinic_name}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label
                                htmlFor="clinic-address"
                                className="font-medium"
                            >
                                {t('settings.clinicAddress')}
                            </Label>
                            <Textarea
                                id="clinic-address"
                                value={data.clinic_address}
                                onChange={(e) =>
                                    setData('clinic_address', e.target.value)
                                }
                                rows={2}
                            />
                            {errors.clinic_address && (
                                <p className="text-sm text-destructive">
                                    {errors.clinic_address}
                                </p>
                            )}
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label
                                    htmlFor="clinic-phone"
                                    className="font-medium"
                                >
                                    {t('settings.clinicPhone')}
                                </Label>
                                <Input
                                    id="clinic-phone"
                                    value={data.phone_number}
                                    onChange={(e) =>
                                        setData('phone_number', e.target.value)
                                    }
                                    dir="ltr"
                                    className="h-10 text-left"
                                />
                                {errors.phone_number && (
                                    <p className="text-sm text-destructive">
                                        {errors.phone_number}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <Label
                                    htmlFor="clinic-email"
                                    className="font-medium"
                                >
                                    {t('settings.clinicEmail')}
                                </Label>
                                <Input
                                    id="clinic-email"
                                    type="email"
                                    value={data.email}
                                    onChange={(e) =>
                                        setData('email', e.target.value)
                                    }
                                    dir="ltr"
                                    className="h-10 text-left"
                                />
                                {errors.email && (
                                    <p className="text-sm text-destructive">
                                        {errors.email}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="font-medium">
                                <CalendarDays className="size-4 text-muted-foreground" />
                                {t('settings.calendarType')}
                            </Label>
                            <Select
                                value={data.calendar_type}
                                onValueChange={(v) =>
                                    setData('calendar_type', v as CalendarType)
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="shamsi">
                                        {t('settings.shamsi')}
                                    </SelectItem>
                                    <SelectItem value="AD">
                                        {t('settings.gregorian')}
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            {errors.calendar_type && (
                                <p className="text-sm text-destructive">
                                    {errors.calendar_type}
                                </p>
                            )}
                        </div>
                    </div>

                    <Button
                        type="submit"
                        disabled={processing}
                        className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                    >
                        {t('common.save')}
                    </Button>
                </form>

                <Separator />

                {/* ── Storage Management ───────────────────────────── */}
                <div className="space-y-6">
                    <div className="flex items-start justify-between gap-3">
                        <Heading
                            variant="small"
                            title={t('settings.storageManagement')}
                            description={t('settings.storageManagementDesc')}
                        />
                        {storageStats.storage_link_exists !== undefined && (
                            <Badge
                                variant="secondary"
                                className={cn(
                                    'shrink-0 font-normal',
                                    storageStats.storage_link_exists
                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
                                        : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
                                )}
                            >
                                {storageStats.storage_link_exists
                                    ? t('settings.storageLinkActive')
                                    : t('settings.storageLinkMissing')}
                            </Badge>
                        )}
                    </div>

                    {storageStats.error ? (
                        <p className="text-sm text-destructive">
                            {t('settings.storageError')}
                        </p>
                    ) : (
                        <>
                            <div className="grid gap-3 sm:grid-cols-2">
                                {storageTiles.map((tile) => (
                                    <InfoTile key={tile.label} {...tile} />
                                ))}
                            </div>

                            {can('setting.edit') && (
                                <div className="flex flex-wrap gap-3">
                                    <Button
                                        type="button"
                                        size="sm"
                                        disabled={storageBusy}
                                        onClick={() =>
                                            setConfirmAction('create')
                                        }
                                        className="bg-emerald-600 text-white hover:bg-emerald-700"
                                    >
                                        <Link2 className="me-2 h-4 w-4" />
                                        {t('settings.createStorageLink')}
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="destructive"
                                        disabled={storageBusy}
                                        onClick={() =>
                                            setConfirmAction('delete')
                                        }
                                    >
                                        <Link2Off className="me-2 h-4 w-4" />
                                        {t('settings.deleteStorageLink')}
                                    </Button>
                                </div>
                            )}
                        </>
                    )}
                </div>

                <Separator />

                {/* ── System Information ───────────────────────────── */}
                <div className="space-y-6">
                    <Heading
                        variant="small"
                        title={t('settings.systemInformation')}
                        description={t('settings.systemInformationDesc')}
                    />

                    {systemInfo.error ? (
                        <p className="text-sm text-destructive">
                            {t('settings.systemInfoError')}
                        </p>
                    ) : (
                        <div className="grid gap-3 sm:grid-cols-2">
                            {systemTiles.map((tile) => (
                                <InfoTile key={tile.label} {...tile} />
                            ))}
                        </div>
                    )}

                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Globe className="size-3.5" />
                        {data.clinic_name || t('app.name')}
                    </div>
                </div>

                {/* ── Storage-link confirm dialog ──────────────────── */}
                <AlertDialog
                    open={confirmAction !== null}
                    onOpenChange={(open) => {
                        if (!open) {
                            setConfirmAction(null);
                        }
                    }}
                >
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>
                                {confirmAction === 'delete'
                                    ? t('settings.deleteStorageLink')
                                    : t('settings.createStorageLink')}
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                                {confirmAction === 'delete'
                                    ? t('settings.confirmDeleteStorageLink')
                                    : t('settings.confirmCreateStorageLink')}
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>
                                {t('common.cancel')}
                            </AlertDialogCancel>
                            <AlertDialogAction
                                onClick={runStorageAction}
                                className={cn(
                                    confirmAction === 'delete' &&
                                        'bg-destructive text-white hover:bg-destructive/90',
                                )}
                            >
                                {t('common.confirm')}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </SettingsLayout>
        </AppLayout>
    );
}
