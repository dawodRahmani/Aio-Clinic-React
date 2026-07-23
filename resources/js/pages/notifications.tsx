import { Head, router, usePage } from '@inertiajs/react';
import { Bell, BellOff, CheckCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { NotificationRow } from '@/modules/appointments/components/notifications/notification-row';
import type { NotificationItem, Paginated } from '@/modules/appointments/types';
import type { BreadcrumbItem } from '@/types';

type NotificationFilter = 'all' | 'unread' | 'read';

interface Props extends Record<string, unknown> {
    notifications: Paginated<NotificationItem>;
    filter: NotificationFilter;
    unread_count: number;
    total_count: number;
}

export default function Notifications() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { notifications, filter, unread_count, total_count } =
        usePage<Props>().props;

    const canMarkRead = can('notification.read');
    const canMarkAll = can('notification.mark_all_read');
    const canDelete = can('notification.delete');

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('notifications.title'), href: '/notifications' },
    ];

    const filterTabs: {
        key: NotificationFilter;
        label: string;
        count: number;
    }[] = [
        {
            key: 'all',
            label: t('notifications.all'),
            count: total_count,
        },
        {
            key: 'unread',
            label: t('notifications.unread'),
            count: unread_count,
        },
        {
            key: 'read',
            label: t('notifications.read'),
            count: total_count - unread_count,
        },
    ];

    function applyFilter(next: NotificationFilter) {
        router.get('/notifications', next === 'all' ? {} : { filter: next }, {
            preserveState: true,
            replace: true,
        });
    }

    function goToPage(page: number) {
        const params: Record<string, string> = { page: String(page) };

        if (filter !== 'all') {
            params.filter = filter;
        }

        router.get('/notifications', params, {
            preserveState: true,
            replace: true,
        });
    }

    function markAllAsRead() {
        router.patch(
            '/notifications/mark-all-read',
            {},
            { preserveScroll: true },
        );
    }

    const emptyKey =
        filter === 'unread'
            ? 'notifications.no_unread'
            : filter === 'read'
              ? 'notifications.no_read'
              : 'notifications.no_notifications';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('notifications.title')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-md">
                            <Bell className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">
                                {t('notifications.title')}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {total_count} {t('notifications.total')} ·{' '}
                                {unread_count} {t('notifications.unread')}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        {/* Filter tabs */}
                        <div className="flex rounded-lg bg-muted p-1">
                            {filterTabs.map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => applyFilter(tab.key)}
                                    className={cn(
                                        'rounded-md px-3 py-1.5 text-sm transition-colors',
                                        filter === tab.key
                                            ? 'bg-background font-medium shadow'
                                            : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    {tab.label} ({tab.count})
                                </button>
                            ))}
                        </div>

                        {canMarkAll && unread_count > 0 && (
                            <Button
                                onClick={markAllAsRead}
                                className="bg-blue-600 text-white shadow-sm hover:bg-blue-700"
                            >
                                <CheckCheck className="me-2 size-4" />
                                {t('notifications.mark_all_read')}
                            </Button>
                        )}
                    </div>
                </div>

                {/* List */}
                {notifications.data.length > 0 ? (
                    <div className="space-y-2">
                        {notifications.data.map((notification) => (
                            <NotificationRow
                                key={notification.id}
                                notification={notification}
                                canMarkRead={canMarkRead}
                                canDelete={canDelete}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-border/60 bg-card px-6 py-16 text-center">
                        <div className="mb-3 flex size-14 items-center justify-center rounded-full bg-muted">
                            <BellOff className="size-7 text-muted-foreground" />
                        </div>
                        <h3 className="text-base font-medium">{t(emptyKey)}</h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {t('notifications.empty_hint')}
                        </p>
                    </div>
                )}

                {/* Pagination */}
                <Pagination
                    currentPage={notifications.current_page ?? 1}
                    totalPages={notifications.last_page ?? 1}
                    onPageChange={goToPage}
                    totalItems={notifications.total}
                    perPage={notifications.per_page}
                />
            </div>
        </AppLayout>
    );
}
