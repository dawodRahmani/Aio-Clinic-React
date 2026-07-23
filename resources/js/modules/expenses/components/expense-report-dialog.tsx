import { Download } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { ShamsiDateInput } from '@/components/ui/shamsi-date-input';
import type { ExpenseCategory } from '../types';

interface Props {
    open: boolean;
    onClose: () => void;
    categories: ExpenseCategory[];
}

/** Date range + category multiselect — opens the printable report in a new tab. */
export function ExpenseReportDialog({ open, onClose, categories }: Props) {
    const { t } = useTranslation();

    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [selected, setSelected] = useState<string[]>([]);
    const [prevOpen, setPrevOpen] = useState(open);

    // Reset when the dialog opens (adjust-state-during-render pattern).
    if (open !== prevOpen) {
        setPrevOpen(open);

        if (open) {
            setFrom('');
            setTo('');
            setSelected([]);
        }
    }

    const toggle = (slug: string, checked: boolean) => {
        setSelected((prev) =>
            checked ? [...prev, slug] : prev.filter((s) => s !== slug),
        );
    };

    const handleGenerate = (e: React.FormEvent) => {
        e.preventDefault();
        const params = new URLSearchParams();

        if (from) {
            params.set('from', from);
        }

        if (to) {
            params.set('to', to);
        }

        for (const slug of selected) {
            params.append('categories[]', slug);
        }

        const query = params.toString();
        window.open(
            `/expenses/report${query ? `?${query}` : ''}`,
            '_blank',
        );
        onClose();
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Download className="size-5 text-green-600 dark:text-green-400" />
                        {t('expense.generate_expense_report')}
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                        {t('expense.download_report')}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleGenerate} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('expense.from')}
                            </Label>
                            <ShamsiDateInput
                                value={from}
                                onChange={setFrom}
                                placeholder={t('expense.select_from_date')}
                                className="h-10 w-full"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('expense.to')}
                            </Label>
                            <ShamsiDateInput
                                value={to}
                                onChange={setTo}
                                placeholder={t('expense.select_to_date')}
                                className="h-10 w-full"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label className="font-medium">
                            {t('expense.categories')}
                        </Label>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            {categories.map((category) => (
                                <label
                                    key={category.slug}
                                    className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm transition hover:bg-muted/50"
                                >
                                    <Checkbox
                                        checked={selected.includes(
                                            category.slug,
                                        )}
                                        onCheckedChange={(checked) =>
                                            toggle(
                                                category.slug,
                                                checked === true,
                                            )
                                        }
                                    />
                                    <span className="truncate">
                                        {category.label}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </div>

                    <DialogFooter className="gap-2 border-t pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            {t('expense.cancel')}
                        </Button>
                        <Button
                            type="submit"
                            className="bg-green-600 text-white hover:bg-green-700"
                        >
                            <Download className="me-2 size-4" />
                            {t('expense.generate')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
