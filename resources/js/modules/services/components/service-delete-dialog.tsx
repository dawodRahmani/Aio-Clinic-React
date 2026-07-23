import { TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { Service } from '../types';

interface ServiceDeleteDialogProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    service: Service | null;
    processing: boolean;
}

/** Delete confirmation for a catalog service. */
export function ServiceDeleteDialog({
    open,
    onClose,
    onConfirm,
    service,
    processing,
}: ServiceDeleteDialogProps) {
    const { t } = useTranslation();

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-[420px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <TriangleAlert className="size-5 text-red-500" />
                        {t('service.delete_service')}
                    </DialogTitle>
                    <DialogDescription>
                        {t('service.delete_service_confirm')}
                        {service && (
                            <span className="mt-1 block font-semibold text-foreground">
                                {service.name} ({service.code})
                            </span>
                        )}
                    </DialogDescription>
                </DialogHeader>

                <DialogFooter className="gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={onClose}>
                        {t('common.cancel')}
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        onClick={onConfirm}
                        disabled={processing}
                    >
                        {t('common.delete')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
