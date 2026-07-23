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
import type { Expense } from '../types';

interface Props {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    expense: Expense | null;
    processing?: boolean;
}

export function ExpenseDeleteDialog({
    open,
    onClose,
    onConfirm,
    expense,
    processing = false,
}: Props) {
    const { t } = useTranslation();

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <AlertTriangle className="size-5 text-red-500" />
                        {t('expense.delete_expense')}
                    </DialogTitle>
                    <DialogDescription>
                        {t('expense.delete_expense_confirm')}
                    </DialogDescription>
                </DialogHeader>

                {expense && (
                    <div className="rounded-lg border bg-muted/40 p-3 text-sm">
                        <p className="font-semibold">{expense.title}</p>
                        <p className="mt-1 text-muted-foreground">
                            {expense.amount.toLocaleString()}{' '}
                            {t('common.currency')}
                        </p>
                    </div>
                )}

                <DialogFooter className="gap-2">
                    <Button type="button" variant="outline" onClick={onClose}>
                        {t('expense.cancel')}
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        onClick={onConfirm}
                        disabled={processing}
                    >
                        {t('expense.delete')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
