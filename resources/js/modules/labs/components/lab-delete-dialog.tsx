import { AlertTriangle } from 'lucide-react';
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

interface LabDeleteDialogProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    /** Dialog title, e.g. t('lab.deleteLaboratory') */
    title: string;
    /** Confirmation sentence, e.g. t('lab.deleteLabConfirm') */
    description: string;
    /** Name of the record being deleted (rendered in bold). */
    name?: string | null;
    processing?: boolean;
}

/**
 * Shared delete-confirmation dialog for the Laboratory module
 * (labs + lab services).
 */
export function LabDeleteDialog({
    open,
    onClose,
    onConfirm,
    title,
    description,
    name,
    processing = false,
}: LabDeleteDialogProps) {
    const { t } = useTranslation();

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-[420px]">
                <DialogHeader>
                    <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                        <AlertTriangle className="size-6 text-red-600 dark:text-red-400" />
                    </div>
                    <DialogTitle className="text-center">{title}</DialogTitle>
                    <DialogDescription className="text-center">
                        {description}
                        {name && (
                            <span className="mt-2 block font-semibold text-foreground">
                                {name}
                            </span>
                        )}
                    </DialogDescription>
                </DialogHeader>

                <DialogFooter className="gap-2 pt-4 sm:justify-center">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={processing}
                    >
                        {t('common.cancel')}
                    </Button>
                    <Button
                        variant="destructive"
                        onClick={onConfirm}
                        disabled={processing}
                        className="bg-red-600 shadow-sm hover:bg-red-700"
                    >
                        {t('common.delete')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
