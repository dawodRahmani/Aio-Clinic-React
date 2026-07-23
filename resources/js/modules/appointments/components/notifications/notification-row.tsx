import { router } from '@inertiajs/react';
import { CalendarDays, Check, Clock, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { formatShamsiDate, formatShamsiDateTime } from '@/lib/date';
import { cn } from '@/lib/utils';
import type { NotificationItem } from '../../types';

interface NotificationRowProps {
    notification: NotificationItem;
    canMarkRead: boolean;
    canDelete: boolean;
}

/** One notification entry on the full notifications page. */
export function NotificationRow({
    notification,
    canMarkRead,
    canDelete,
}: NotificationRowProps) {
    const { t } = useTranslation();
    const [busy, setBusy] = useState(false);
    const isUnread = !notification.read_at;

    function markAsRead() {
        setBusy(true);
        router.patch(
            `/notifications/${notification.id}/read`,
            {},
            { preserveScroll: true, onFinish: () => setBusy(false) },
        );
    }

    function remove() {
        setBusy(true);
        router.delete(`/notifications/${notification.id}`, {
            preserveScroll: true,
            onFinish: () => setBusy(false),
        });
    }

    return (
        <div
            className={cn(
                'rounded-lg border border-border/60 transition-colors',
                isUnread ? 'bg-card' : 'bg-muted/40',
            )}
        >
            <div className="flex items-start justify-between gap-4 p-4">
                <div className="min-w-0 flex-1">
                    {/* Meta line */}
                    <div className="mb-1.5 flex items-center gap-2">
                        {isUnread && (
                            <span className="size-2 shrink-0 rounded-full bg-blue-500" />
                        )}
                        <span className="text-xs text-muted-foreground">
                            {formatShamsiDateTime(notification.created_at)}
                        </span>
                        {!isUnread && (
                            <span className="flex items-center gap-0.5 text-xs text-emerald-600 dark:text-emerald-400">
                                <Check className="size-3" />
                                {t('notifications.read')}
                            </span>
                        )}
                    </div>

                    {/* Message */}
                    <p
                        className={cn(
                            'text-sm',
                            isUnread ? 'font-medium' : 'text-muted-foreground',
                        )}
                    >
                        {notification.data.message}
                    </p>

                    {/* Appointment date/time */}
                    {notification.data.date && notification.data.time && (
                        <div className="mt-1.5 flex items-center gap-4 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                                <CalendarDays className="size-3.5" />
                                {formatShamsiDate(notification.data.date)}
                            </span>
                            <span className="flex items-center gap-1">
                                <Clock className="size-3.5" />
                                <span dir="ltr">{notification.data.time}</span>
                            </span>
                        </div>
                    )}
                </div>

                {/* Actions */}
                <div className="flex shrink-0 items-center gap-1.5">
                    {isUnread && canMarkRead && (
                        <Button
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            onClick={markAsRead}
                            className="h-8 text-xs text-blue-600 hover:bg-blue-50 hover:text-blue-700 dark:text-blue-400 dark:hover:bg-blue-900/20"
                        >
                            {t('notifications.mark_read')}
                        </Button>
                    )}
                    {canDelete && (
                        <Button
                            variant="ghost"
                            size="icon"
                            disabled={busy}
                            onClick={remove}
                            className="size-8 text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-900/20"
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}
