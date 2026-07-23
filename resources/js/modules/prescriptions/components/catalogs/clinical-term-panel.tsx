import { useForm } from '@inertiajs/react';
import { Check, Edit, ListChecks, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePermissions } from '@/hooks/use-permissions';
import type { ClinicalTerm } from '@/modules/prescriptions/types';
import { CatalogDeleteDialog } from './catalog-delete-dialog';

interface ClinicalTermPanelProps {
    category: string;
    terms: ClinicalTerm[];
}

/** One inline-editable term row. */
function TermRow({ term }: { term: ClinicalTerm }) {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const canManage = can('clinical_terms.manage');

    const [editing, setEditing] = useState(false);
    const form = useForm<{ name: string }>({ name: term.name });
    const { data, setData, errors } = form;

    const startEdit = () => {
        form.clearErrors();
        form.setData('name', term.name);
        setEditing(true);
    };

    const save = () => {
        form.patch(`/prescription/clinical-data/${term.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditing(false),
        });
    };

    return (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-border/50 bg-card p-3 shadow-sm">
            {editing ? (
                <div className="flex flex-1 items-center gap-2">
                    <div className="flex-1">
                        <Input
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    save();
                                }
                            }}
                            className="h-9"
                            autoFocus
                        />
                        <InputError message={errors.name} className="mt-1" />
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={save}
                        disabled={form.processing}
                        className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-900/20"
                        aria-label={t('common.save')}
                    >
                        <Check className="size-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditing(false)}
                        className="h-8 w-8 p-0 text-muted-foreground"
                        aria-label={t('common.cancel')}
                    >
                        <X className="size-4" />
                    </Button>
                </div>
            ) : (
                <>
                    <span className="text-sm">{term.name}</span>
                    {canManage && (
                        <div className="flex shrink-0 items-center gap-1">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={startEdit}
                                className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-900/20"
                                aria-label={t('clinical_data.editTerm')}
                            >
                                <Edit className="size-4" />
                            </Button>
                            <DeleteTermButton term={term} />
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

function DeleteTermButton({ term }: { term: ClinicalTerm }) {
    const { t } = useTranslation();
    const form = useForm({});
    const [open, setOpen] = useState(false);

    const confirmDelete = () => {
        form.delete(`/prescription/clinical-data/${term.id}`, {
            preserveScroll: true,
            onSuccess: () => setOpen(false),
        });
    };

    return (
        <>
            <Button
                variant="ghost"
                size="sm"
                onClick={() => setOpen(true)}
                className="h-8 w-8 p-0 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                aria-label={t('clinical_data.deleteTerm')}
            >
                <Trash2 className="size-4" />
            </Button>

            <CatalogDeleteDialog
                open={open}
                onClose={() => setOpen(false)}
                onConfirm={confirmDelete}
                title={t('clinical_data.deleteTerm')}
                description={t('clinical_data.deleteConfirm')}
                itemName={term.name}
                processing={form.processing}
            />
        </>
    );
}

/**
 * One clinical-data category tab: inline add form at the top plus a grid of
 * editable term cards.
 */
export function ClinicalTermPanel({ category, terms }: ClinicalTermPanelProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const canManage = can('clinical_terms.manage');

    const addForm = useForm<{ category: string; name: string }>({
        category,
        name: '',
    });

    const handleAdd = (e: React.FormEvent) => {
        e.preventDefault();

        if (!addForm.data.name.trim()) {
            return;
        }

        addForm.post('/prescription/clinical-data', {
            preserveScroll: true,
            onSuccess: () => addForm.setData({ category, name: '' }),
        });
    };

    return (
        <div className="space-y-4">
            {canManage && (
                <form
                    onSubmit={handleAdd}
                    className="rounded-xl border border-border/50 bg-card p-4 shadow-sm"
                >
                    <div className="flex items-center gap-2">
                        <Input
                            value={addForm.data.name}
                            onChange={(e) =>
                                addForm.setData({
                                    category,
                                    name: e.target.value,
                                })
                            }
                            placeholder={t('clinical_data.newTermPlaceholder')}
                            className="h-10"
                        />
                        <Button
                            type="submit"
                            disabled={addForm.processing}
                            className="h-10 shrink-0 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                        >
                            <Plus className="me-2 size-4" />
                            {t('common.add')}
                        </Button>
                    </div>
                    <InputError
                        message={addForm.errors.name}
                        className="mt-1"
                    />
                </form>
            )}

            {terms.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-border/50 bg-card py-16 text-muted-foreground shadow-sm">
                    <ListChecks className="mb-3 size-12 opacity-30" />
                    <p className="text-lg font-medium">
                        {t('clinical_data.noRecords')}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {terms.map((term) => (
                        <TermRow key={term.id} term={term} />
                    ))}
                </div>
            )}
        </div>
    );
}
