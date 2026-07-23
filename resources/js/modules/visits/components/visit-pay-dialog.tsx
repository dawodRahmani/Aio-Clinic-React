import { useTranslation } from 'react-i18next';
import { router } from '@inertiajs/react';
import { Banknote } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { Visit } from '../types';

interface VisitPayDialogProps {
    open: boolean;
    onClose: () => void;
    visit: Visit | null;
}

export function VisitPayDialog({ open, onClose, visit }: VisitPayDialogProps) {
    const { t } = useTranslation();

    const handleConfirm = () => {
        if (!visit) return;
        router.patch(`/visits/${visit.id}/pay`, {}, {
            onSuccess: () => onClose(),
        });
    };

    const formattedAmount = visit
        ? `${visit.fee.toLocaleString()} ${t('common.currency')}`
        : '';

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[420px]">
                <DialogHeader>
                    <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30 mb-2">
                        <Banknote className="size-6 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <DialogTitle className="text-center">
                        {t('visits.pay')}
                    </DialogTitle>
                    <DialogDescription className="text-center">
                        {t('visits.payConfirm', { amount: formattedAmount })}
                        {visit && (
                            <span className="block mt-2 font-semibold text-foreground">
                                {visit.patient_name}
                            </span>
                        )}
                    </DialogDescription>
                </DialogHeader>

                <DialogFooter className="gap-2 pt-4 sm:justify-center">
                    <Button variant="outline" onClick={onClose}>
                        {t('common.cancel')}
                    </Button>
                    <Button
                        onClick={handleConfirm}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                    >
                        {t('common.confirm')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
