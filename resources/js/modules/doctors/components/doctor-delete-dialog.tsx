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
import { Spinner } from '@/components/ui/spinner';
import type { Doctor } from '../types';

interface DoctorDeleteDialogProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    doctor: Doctor | null;
    processing?: boolean;
}

export function DoctorDeleteDialog({
    open,
    onClose,
    onConfirm,
    doctor,
    processing = false,
}: DoctorDeleteDialogProps) {
    const { t } = useTranslation();

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[420px]">
                <DialogHeader>
                    <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                        <AlertTriangle className="size-6 text-red-600 dark:text-red-400" />
                    </div>
                    <DialogTitle className="text-center">
                        {t('doctors.deleteDoctor')}
                    </DialogTitle>
                    <DialogDescription className="text-center">
                        {t('doctors.deleteConfirm')}
                        {doctor && (
                            <span className="mt-2 block font-semibold text-foreground">
                                {doctor.name}
                            </span>
                        )}
                        <span className="mt-1 block text-xs text-red-500">
                            {t('doctors.deleteWarning')}
                        </span>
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
                        {processing && <Spinner className="me-2" />}
                        {t('common.delete')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
