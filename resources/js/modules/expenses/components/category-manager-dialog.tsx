import { router } from '@inertiajs/react';
import { Check, Eye, EyeOff, SquarePen, Tag, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePermissions } from '@/hooks/use-permissions';
import type { ExpenseCategory } from '../types';

interface Props {
    open: boolean;
    onClose: () => void;
    /** All categories (active + inactive) with `in_use` flags */
    categories: ExpenseCategory[];
}

export function CategoryManagerDialog({ open, onClose, categories }: Props) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    const [name, setName] = useState('');
    const [active, setActive] = useState(true);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [prevOpen, setPrevOpen] = useState(open);

    function resetForm() {
        setName('');
        setActive(true);
        setEditingId(null);
        setError(null);
    }

    // Reset the form when the dialog opens (adjust-state-during-render pattern).
    if (open !== prevOpen) {
        setPrevOpen(open);

        if (open) {
            resetForm();
        }
    }

    const firstError = (errors: Record<string, string>) => {
        const message = Object.values(errors)[0];

        if (message) {
            setError(message);
            toast.error(message);
        }
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setProcessing(true);

        const payload = { name: name.trim(), is_active: active };
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(
                    editingId
                        ? t('expense.category_updated')
                        : t('expense.category_created'),
                );
                resetForm();
            },
            onError: firstError,
            onFinish: () => setProcessing(false),
        };

        if (editingId) {
            router.patch(
                `/expenses/categories/${editingId}`,
                payload,
                options,
            );
        } else {
            router.post('/expenses/categories', payload, options);
        }
    };

    const handleEdit = (category: ExpenseCategory) => {
        setEditingId(category.id);
        setName(category.name);
        setActive(category.is_active);
        setError(null);
    };

    const handleToggle = (category: ExpenseCategory) => {
        router.patch(
            `/expenses/categories/${category.id}`,
            { name: category.name, is_active: !category.is_active },
            {
                preserveScroll: true,
                onSuccess: () =>
                    toast.success(t('expense.category_updated')),
                onError: firstError,
            },
        );
    };

    const handleDelete = (category: ExpenseCategory) => {
        if (category.in_use) {
            toast.error(t('expense.category_in_use'));

            return;
        }

        if (!window.confirm(t('expense.delete_category_confirm'))) {
            return;
        }

        router.delete(`/expenses/categories/${category.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(t('expense.category_deleted'));

                if (editingId === category.id) {
                    resetForm();
                }
            },
            onError: firstError,
        });
    };

    const canEdit = can('expense.edit');
    const canDelete = can('expense.delete');

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>
                        {t('expense.categories_management')}
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                        {t('expense.manage_categories')}
                    </DialogDescription>
                </DialogHeader>

                {/* Add / edit form */}
                {can('expense.create') && (
                    <form onSubmit={handleSave} className="space-y-3">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                            <div className="flex-1 space-y-1.5">
                                <Label
                                    htmlFor="cat-name"
                                    className="font-medium"
                                >
                                    {t('expense.category_name')}
                                </Label>
                                <Input
                                    id="cat-name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder={t('expense.category_name')}
                                    className="h-10"
                                    required
                                    minLength={2}
                                />
                            </div>
                            <label className="flex shrink-0 cursor-pointer items-center gap-2 pb-2.5 text-sm">
                                <Checkbox
                                    checked={active}
                                    onCheckedChange={(checked) =>
                                        setActive(checked === true)
                                    }
                                />
                                {t('expense.active')}
                            </label>
                            <div className="flex shrink-0 gap-2">
                                <Button
                                    type="submit"
                                    disabled={processing || !name.trim()}
                                    className="h-10 bg-emerald-600 text-white hover:bg-emerald-700"
                                >
                                    <Check className="me-1 size-4" />
                                    {editingId
                                        ? t('expense.save_category')
                                        : t('expense.add_category')}
                                </Button>
                                {editingId && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="h-10"
                                        onClick={resetForm}
                                    >
                                        {t('expense.cancel')}
                                    </Button>
                                )}
                            </div>
                        </div>
                        {error && (
                            <p className="text-sm text-red-600 dark:text-red-400">
                                {error}
                            </p>
                        )}
                    </form>
                )}

                {/* Category list */}
                <div className="max-h-72 overflow-y-auto border-t pt-3">
                    {categories.length === 0 && (
                        <p className="py-4 text-center text-sm text-muted-foreground">
                            {t('expense.no_categories')}
                        </p>
                    )}
                    {categories.map((category) => (
                        <div
                            key={category.id}
                            className="flex items-center justify-between gap-2 border-b border-border/60 px-1 py-2 last:border-0"
                        >
                            <div className="flex min-w-0 items-center gap-2">
                                <Tag className="size-4 shrink-0 text-muted-foreground" />
                                <span className="truncate text-sm">
                                    {category.label}
                                </span>
                                {!category.is_active && (
                                    <Badge variant="secondary">
                                        {t('expense.inactive')}
                                    </Badge>
                                )}
                            </div>
                            <div className="inline-flex shrink-0 items-center gap-1">
                                {canEdit && (
                                    <button
                                        type="button"
                                        onClick={() => handleToggle(category)}
                                        title={
                                            category.is_active
                                                ? t('expense.inactive')
                                                : t('expense.active')
                                        }
                                        className="rounded-md p-1.5 text-muted-foreground transition hover:bg-muted"
                                    >
                                        {category.is_active ? (
                                            <Eye className="size-4" />
                                        ) : (
                                            <EyeOff className="size-4" />
                                        )}
                                    </button>
                                )}
                                {canEdit && (
                                    <button
                                        type="button"
                                        onClick={() => handleEdit(category)}
                                        title={t('expense.edit')}
                                        className="rounded-md p-1.5 text-emerald-600 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
                                    >
                                        <SquarePen className="size-4" />
                                    </button>
                                )}
                                {canDelete && (
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(category)}
                                        disabled={category.in_use}
                                        title={
                                            category.in_use
                                                ? t('expense.category_in_use')
                                                : t('expense.delete')
                                        }
                                        className="rounded-md p-1.5 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-red-400 dark:hover:bg-red-900/30"
                                    >
                                        <Trash2 className="size-4" />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onClose}>
                        {t('common.close')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
