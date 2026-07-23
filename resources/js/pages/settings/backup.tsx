import { Head, usePage } from '@inertiajs/react';
import { Database, Download, Image as ImageIcon, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Heading from '@/components/heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import type { BreadcrumbItem } from '@/types';

// ── Types (contract with BackupController@edit) ──────────────────────────────

interface DatabaseInfo {
    driver: string;
    name: string;
}

interface Props extends Record<string, unknown> {
    database: DatabaseInfo;
    errors: Record<string, string>;
}

/** Human label for the configured DB driver. */
function driverLabel(driver: string): string {
    switch (driver) {
        case 'sqlite':
            return 'SQLite';
        case 'mysql':
            return 'MySQL';
        case 'mariadb':
            return 'MariaDB';
        default:
            return driver;
    }
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function BackupSettings() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { database, errors } = usePage<Props>().props;
    const backupError = errors?.backup;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('settings.title'), href: '/settings/profile' },
        { title: t('backup.nav'), href: '/settings/backup' },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('backup.title')} />
            <h1 className="sr-only">{t('backup.title')}</h1>

            <SettingsLayout>
                <div className="space-y-6">
                    <Heading
                        variant="small"
                        title={t('backup.exportsTitle')}
                        description={t('backup.exportsDesc')}
                    />

                    {/* Inline error from the backend (errors.backup) */}
                    {backupError && (
                        <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                            <XCircle className="mt-0.5 size-4 shrink-0" />
                            <span>{backupError}</span>
                        </div>
                    )}

                    {can('backup.download') ? (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            {/* ── Database export ──────────────────────── */}
                            <div className="flex flex-col rounded-xl border border-border/60 bg-card p-4">
                                <div className="mb-2 flex items-center gap-2">
                                    <div className="rounded-md bg-blue-100 p-2 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400">
                                        <Database className="size-4" />
                                    </div>
                                    <p className="font-medium">
                                        {t('backup.downloadDatabase')}
                                    </p>
                                    <Badge
                                        variant="secondary"
                                        className="ms-auto font-normal"
                                        dir="ltr"
                                    >
                                        {driverLabel(database.driver)}
                                    </Badge>
                                </div>
                                <p className="mb-4 flex-1 text-sm text-muted-foreground">
                                    {t('backup.downloadDatabaseDesc')}
                                </p>
                                <Button
                                    type="button"
                                    onClick={() =>
                                        window.open(
                                            '/settings/backup/database',
                                            '_blank',
                                        )
                                    }
                                    className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                                >
                                    <Download className="me-2 size-4" />
                                    {t('backup.downloadDatabase')}
                                </Button>
                            </div>

                            {/* ── Files export ─────────────────────────── */}
                            <div className="flex flex-col rounded-xl border border-border/60 bg-card p-4">
                                <div className="mb-2 flex items-center gap-2">
                                    <div className="rounded-md bg-purple-100 p-2 text-purple-600 dark:bg-purple-900/40 dark:text-purple-400">
                                        <ImageIcon className="size-4" />
                                    </div>
                                    <p className="font-medium">
                                        {t('backup.downloadFiles')}
                                    </p>
                                </div>
                                <p className="mb-4 flex-1 text-sm text-muted-foreground">
                                    {t('backup.downloadFilesDesc')}
                                </p>
                                <Button
                                    type="button"
                                    onClick={() =>
                                        window.open(
                                            '/settings/backup/files',
                                            '_blank',
                                        )
                                    }
                                    className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                                >
                                    <Download className="me-2 size-4" />
                                    {t('backup.downloadFiles')}
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                            {t('backup.noPermission')}
                        </p>
                    )}
                </div>
            </SettingsLayout>
        </AppLayout>
    );
}
