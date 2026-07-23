import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    CloudUpload,
    Loader2,
    PlugZap,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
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
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { formatShamsiDateTime } from '@/lib/date';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

// ── Types (contract with SyncController) ─────────────────────────────────────

type SyncRole = 'client' | 'server' | 'both';

interface SyncSettings {
    role: SyncRole;
    server_url: string;
    client_id: string;
    token: string;
    keep_versions: number;
    server_clients_text: string;
    last_synced_at: string | null;
}

interface SyncTest {
    ok: boolean;
    error?: string;
}

interface SyncResult {
    ok?: boolean;
    version?: number | string;
    uploaded_objects?: number;
    error?: string;
}

interface FlashData {
    success?: string;
    syncTest?: SyncTest;
    syncResult?: SyncResult;
}

interface Props extends Record<string, unknown> {
    sync: SyncSettings;
    flash?: FlashData;
    errors: Record<string, string>;
}

/** Flash payloads may arrive under `flash` or as top-level props. */
function readFlash(props: Record<string, unknown>): FlashData {
    const flash = (props.flash ?? {}) as FlashData;

    return {
        success: flash.success ?? (props.success as FlashData['success']),
        syncTest: flash.syncTest ?? (props.syncTest as FlashData['syncTest']),
        syncResult:
            flash.syncResult ?? (props.syncResult as FlashData['syncResult']),
    };
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function SyncSettingsPage() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const pageProps = usePage<Props>().props;
    const { sync } = pageProps;
    const flash = readFlash(pageProps);
    const syncError = pageProps.errors?.sync;
    const canEdit = can('setting.edit');

    const form = useForm({
        role: sync.role || 'client',
        server_url: sync.server_url ?? '',
        client_id: sync.client_id ?? '',
        token: sync.token ?? '',
        keep_versions: String(sync.keep_versions ?? 10),
        server_clients_text: sync.server_clients_text ?? '',
    });
    const { data, setData, errors, processing } = form;

    const [showToken, setShowToken] = useState(false);
    const [testing, setTesting] = useState(false);
    const [syncing, setSyncing] = useState(false);

    const isClient = data.role === 'client' || data.role === 'both';
    const isServer = data.role === 'server' || data.role === 'both';

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        form.post('/settings/sync', {
            preserveScroll: true,
            onSuccess: () => toast.success(t('sync.saved')),
        });
    }

    function testConnection() {
        router.post(
            '/settings/sync/test',
            { server_url: data.server_url, token: data.token },
            {
                preserveScroll: true,
                onStart: () => setTesting(true),
                onFinish: () => setTesting(false),
                onSuccess: (page) => {
                    const result = readFlash(page.props).syncTest;

                    if (result?.ok) {
                        toast.success(t('sync.connected'));
                    } else if (result) {
                        toast.error(result.error ?? t('sync.failed'));
                    }
                },
            },
        );
    }

    function syncNow() {
        router.post(
            '/settings/sync/run',
            {},
            {
                preserveScroll: true,
                onStart: () => setSyncing(true),
                onFinish: () => setSyncing(false),
                onSuccess: (page) => {
                    const result = readFlash(page.props).syncResult;
                    toast.success(
                        result?.version != null
                            ? t('sync.syncSuccess', {
                                  version: result.version,
                                  uploaded: result.uploaded_objects ?? 0,
                              })
                            : t('sync.synced'),
                    );
                },
                onError: (formErrors) =>
                    toast.error(
                        formErrors.sync ??
                            t('sync.syncFailed', {
                                error: t('sync.unknownError'),
                            }),
                    ),
            },
        );
    }

    const testResult = flash.syncTest;
    const syncResult = flash.syncResult;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('settings.title'), href: '/settings/profile' },
        { title: t('sync.nav'), href: '/settings/sync' },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('sync.title')} />
            <h1 className="sr-only">{t('sync.title')}</h1>

            <SettingsLayout>
                <div className="space-y-6">
                    <Heading
                        variant="small"
                        title={t('sync.title')}
                        description={t('sync.description')}
                    />

                    {/* ── Sync now + last-synced status ────────────── */}
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border/60 bg-card p-4">
                        <div className="space-y-0.5">
                            <p className="text-sm font-medium">
                                {t('sync.lastSynced')}
                            </p>
                            <p className="text-sm text-muted-foreground">
                                {sync.last_synced_at
                                    ? formatShamsiDateTime(sync.last_synced_at)
                                    : t('sync.neverSynced')}
                            </p>
                        </div>
                        {canEdit && (
                            <Button
                                type="button"
                                disabled={syncing}
                                onClick={syncNow}
                                className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                            >
                                {syncing ? (
                                    <Loader2 className="me-2 size-4 animate-spin" />
                                ) : (
                                    <CloudUpload className="me-2 size-4" />
                                )}
                                {syncing
                                    ? t('sync.syncing')
                                    : t('sync.syncNow')}
                            </Button>
                        )}
                    </div>

                    {/* Sync result panel */}
                    {syncResult && (
                        <div
                            className={cn(
                                'flex items-start gap-2 rounded-lg border p-3 text-sm',
                                syncResult.ok
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-300'
                                    : 'border-destructive/40 bg-destructive/10 text-destructive',
                            )}
                        >
                            {syncResult.ok ? (
                                <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                            ) : (
                                <XCircle className="mt-0.5 size-4 shrink-0" />
                            )}
                            <span>
                                {syncResult.ok
                                    ? t('sync.syncSuccess', {
                                          version: syncResult.version ?? '—',
                                          uploaded:
                                              syncResult.uploaded_objects ?? 0,
                                      })
                                    : t('sync.syncFailed', {
                                          error:
                                              syncResult.error ??
                                              t('sync.unknownError'),
                                      })}
                            </span>
                        </div>
                    )}

                    {/* Inline error from the backend (errors.sync) */}
                    {syncError && (
                        <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                            <XCircle className="mt-0.5 size-4 shrink-0" />
                            <span>{syncError}</span>
                        </div>
                    )}

                    <Separator />

                    {/* ── Settings form ────────────────────────────── */}
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {/* Role */}
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('sync.role')}
                            </Label>
                            <Select
                                value={data.role}
                                onValueChange={(value) =>
                                    setData('role', value as SyncRole)
                                }
                                disabled={!canEdit}
                            >
                                <SelectTrigger className="h-10 w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="client">
                                        {t('sync.roleClient')}
                                    </SelectItem>
                                    <SelectItem value="server">
                                        {t('sync.roleServer')}
                                    </SelectItem>
                                    <SelectItem value="both">
                                        {t('sync.roleBoth')}
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            <InputError message={errors.role} />
                        </div>

                        {/* Client settings */}
                        {isClient && (
                            <div className="space-y-4 rounded-xl border border-border/60 bg-card p-4">
                                <p className="text-sm font-semibold">
                                    {t('sync.clientSection')}
                                </p>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="sync-server-url"
                                        className="font-medium"
                                    >
                                        {t('sync.serverUrl')}
                                    </Label>
                                    <Input
                                        id="sync-server-url"
                                        type="url"
                                        value={data.server_url}
                                        onChange={(e) =>
                                            setData(
                                                'server_url',
                                                e.target.value,
                                            )
                                        }
                                        dir="ltr"
                                        className="h-10 text-left"
                                        placeholder="https://sync.yourdomain.com"
                                        disabled={!canEdit}
                                    />
                                    <InputError message={errors.server_url} />
                                </div>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="sync-client-id"
                                            className="font-medium"
                                        >
                                            {t('sync.clientId')}
                                        </Label>
                                        <Input
                                            id="sync-client-id"
                                            value={data.client_id}
                                            onChange={(e) =>
                                                setData(
                                                    'client_id',
                                                    e.target.value,
                                                )
                                            }
                                            dir="ltr"
                                            className="h-10 text-left"
                                            placeholder="clinic-kabul-01"
                                            disabled={!canEdit}
                                        />
                                        <InputError
                                            message={errors.client_id}
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="sync-token"
                                            className="font-medium"
                                        >
                                            {t('sync.token')}
                                        </Label>
                                        <div className="relative">
                                            <Input
                                                id="sync-token"
                                                type={
                                                    showToken
                                                        ? 'text'
                                                        : 'password'
                                                }
                                                value={data.token}
                                                onChange={(e) =>
                                                    setData(
                                                        'token',
                                                        e.target.value,
                                                    )
                                                }
                                                dir="ltr"
                                                autoComplete="new-password"
                                                className="h-10 pe-14 text-left"
                                                disabled={!canEdit}
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setShowToken(
                                                        (value) => !value,
                                                    )
                                                }
                                                className="absolute inset-y-0 end-0 px-3 text-xs text-muted-foreground hover:text-foreground"
                                            >
                                                {showToken
                                                    ? t('sync.hide')
                                                    : t('sync.show')}
                                            </button>
                                        </div>
                                        <InputError message={errors.token} />
                                    </div>
                                </div>

                                {canEdit && (
                                    <div className="flex flex-wrap items-center gap-3">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            disabled={testing}
                                            onClick={testConnection}
                                        >
                                            {testing ? (
                                                <Loader2 className="me-2 size-4 animate-spin" />
                                            ) : (
                                                <PlugZap className="me-2 size-4" />
                                            )}
                                            {testing
                                                ? t('sync.testing')
                                                : t('sync.testConnection')}
                                        </Button>
                                        {testResult && (
                                            <span
                                                className={cn(
                                                    'flex items-center gap-1.5 text-sm',
                                                    testResult.ok
                                                        ? 'text-emerald-600'
                                                        : 'text-destructive',
                                                )}
                                            >
                                                {testResult.ok ? (
                                                    <>
                                                        <CheckCircle2 className="size-4" />
                                                        {t('sync.connected')}
                                                    </>
                                                ) : (
                                                    <>
                                                        <XCircle className="size-4" />
                                                        {testResult.error ??
                                                            t('sync.failed')}
                                                    </>
                                                )}
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Server settings */}
                        {isServer && (
                            <div className="space-y-4 rounded-xl border border-border/60 bg-card p-4">
                                <p className="text-sm font-semibold">
                                    {t('sync.serverSection')}
                                </p>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="sync-clients"
                                        className="font-medium"
                                    >
                                        {t('sync.authorizedClinics')}
                                    </Label>
                                    <p className="text-xs text-muted-foreground">
                                        {t('sync.authorizedClinicsHint')}
                                    </p>
                                    <Textarea
                                        id="sync-clients"
                                        value={data.server_clients_text}
                                        onChange={(e) =>
                                            setData(
                                                'server_clients_text',
                                                e.target.value,
                                            )
                                        }
                                        rows={4}
                                        spellCheck={false}
                                        dir="ltr"
                                        className="text-left font-mono"
                                        placeholder={
                                            'clinic-kabul-01:long-random-secret\nclinic-herat-02:another-secret'
                                        }
                                        disabled={!canEdit}
                                    />
                                    <InputError
                                        message={errors.server_clients_text}
                                    />
                                </div>

                                <div className="max-w-48 space-y-1.5">
                                    <Label
                                        htmlFor="sync-keep-versions"
                                        className="font-medium"
                                    >
                                        {t('sync.keepVersions')}
                                    </Label>
                                    <Input
                                        id="sync-keep-versions"
                                        type="number"
                                        min={1}
                                        max={100}
                                        value={data.keep_versions}
                                        onChange={(e) =>
                                            setData(
                                                'keep_versions',
                                                e.target.value,
                                            )
                                        }
                                        dir="ltr"
                                        className="h-10 text-left"
                                        disabled={!canEdit}
                                    />
                                    <InputError
                                        message={errors.keep_versions}
                                    />
                                </div>
                            </div>
                        )}

                        {/* Save */}
                        {canEdit && (
                            <div className="flex items-center gap-3 pt-2">
                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                                >
                                    {t('sync.save')}
                                </Button>
                                {form.recentlySuccessful && (
                                    <span className="flex items-center gap-1.5 text-sm text-emerald-600">
                                        <CheckCircle2 className="size-4" />
                                        {t('sync.saved')}
                                    </span>
                                )}
                            </div>
                        )}
                    </form>
                </div>
            </SettingsLayout>
        </AppLayout>
    );
}
