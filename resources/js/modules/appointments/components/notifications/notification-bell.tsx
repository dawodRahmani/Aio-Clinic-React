import { Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    Bell,
    BellOff,
    CalendarDays,
    X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatShamsiDate, formatShamsiDateTime } from '@/lib/date';
import type { NotificationItem } from '../../types';

interface SharedNotificationProps extends Record<string, unknown> {
    notifications?: {
        unread_count?: number;
        recent?: NotificationItem[];
    };
    /** Present on the /notifications page, where the shared prop is overridden. */
    unread_count?: number;
}

/**
 * Top-bar notifications bell fed by the shared Inertia `notifications` prop.
 * Shows an unread badge, a recent-items dropdown with mark-read actions and
 * a link to the full /notifications page.
 */
export function NotificationBell() {
    const { t } = useTranslation();
    const props = usePage<SharedNotificationProps>().props;

    // On the /notifications page the controller's paginator prop shadows the
    // shared header payload, so guard the shape before using it.
    const recent = Array.isArray(props.notifications?.recent)
        ? props.notifications.recent
        : [];
    const unreadCount =
        typeof props.notifications?.unread_count === 'number'
            ? props.notifications.unread_count
            : typeof props.unread_count === 'number'
              ? props.unread_count
              : 0;

    function markAsRead(id: string) {
        router.patch(`/notifications/${id}/read`, {}, { preserveScroll: true });
    }

    function markAllAsRead() {
        router.patch(
            '/notifications/mark-all-read',
            {},
            { preserveScroll: true },
        );
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="relative h-8 w-8 shrink-0"
                    aria-label={t('notifications.title')}
                >
                    <Bell className="size-4" />
                    {unreadCount > 0 && (
                        <span className="absolute -end-0.5 -top-0.5 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-semibold text-white ring-2 ring-background">
                            {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                    )}
                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-80 p-0 sm:w-96">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
                    <div className="flex items-center gap-2">
                        <Bell className="size-4 text-muted-foreground" />
                        <h3 className="text-sm font-semibold">
                            {t('notifications.title')}
                        </h3>
                        {unreadCount > 0 && (
                            <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-medium text-red-700 dark:bg-red-900/40 dark:text-red-300">
                                {unreadCount}
                            </span>
                        )}
                    </div>
                    {unreadCount > 0 && (
                        <button
                            type="button"
                            onClick={markAllAsRead}
                            className="text-xs font-medium text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                        >
                            {t('notifications.mark_all_read')}
                        </button>
                    )}
                </div>

                {/* List */}
                <div className="max-h-96 overflow-y-auto">
                    {recent.length > 0 ? (
                        recent.map((notification) => (
                            <div
                                key={notification.id}
                                className="group border-b border-border/40 px-4 py-3 text-sm transition-colors hover:bg-muted/40"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex min-w-0 flex-1 gap-3">
                                        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                                            <CalendarDays className="size-4" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="leading-snug font-medium">
                                                {notification.data.message}
                                            </p>
                                            {notification.data.date &&
                                                notification.data.time && (
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                        {formatShamsiDate(
                                                            notification.data
                                                                .date,
                                                        )}
                                                        {' · '}
                                                        <span dir="ltr">
                                                            {
                                                                notification
                                                                    .data.time
                                                            }
                                                        </span>
                                                    </p>
                                                )}
                                            <p className="mt-0.5 text-xs text-muted-foreground/70">
                                                {formatShamsiDateTime(
                                                    notification.created_at,
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                    {!notification.read_at && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                markAsRead(notification.id)
                                            }
                                            className="rounded-md p-1 text-muted-foreground opacity-0 transition group-hover:opacity-100 hover:bg-accent hover:text-foreground"
                                            aria-label={t(
                                                'notifications.mark_read',
                                            )}
                                        >
                                            <X className="size-4" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="px-4 py-10 text-center">
                            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-muted">
                                <BellOff className="size-6 text-muted-foreground" />
                            </div>
                            <p className="text-sm text-muted-foreground">
                                {t('notifications.no_new')}
                            </p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="border-t border-border/60 bg-muted/40 px-4 py-2.5 text-center">
                    <Link
                        href="/notifications"
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                        <span>{t('notifications.view_all')}</span>
                        <ArrowLeft className="hidden size-3 rtl:block" />
                        <ArrowRight className="size-3 rtl:hidden" />
                    </Link>
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
