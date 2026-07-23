import { useForm } from '@inertiajs/react';
import { Check, Plus, X } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { DrugForm } from '@/modules/prescriptions/types';

interface DrugFormEditorProps {
    /** Form being edited, or null when adding a new one. */
    editing: DrugForm | null;
    onCancelEdit: () => void;
}

/** Inline add / edit card for the drug form catalog (name + name_dari). */
export function DrugFormEditor({ editing, onCancelEdit }: DrugFormEditorProps) {
    const { t } = useTranslation();
    const isEditing = !!editing;

    const form = useForm<{ name: string; name_dari: string }>({
        name: '',
        name_dari: '',
    });
    const { data, setData, errors } = form;

    useEffect(() => {
        form.clearErrors();
        form.setData({
            name: editing?.name ?? '',
            name_dari: editing?.name_dari ?? '',
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editing]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onCancelEdit();
            },
        };

        if (isEditing && editing) {
            form.patch(`/prescription/drug-forms/${editing.id}`, options);
        } else {
            form.post('/prescription/drug-forms', options);
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 items-end gap-3 rounded-xl border border-border/50 bg-card p-4 shadow-sm md:grid-cols-3"
        >
            <div className="space-y-1.5">
                <Label htmlFor="form-name" className="font-medium">
                    {t('drug_forms.nameEn')}{' '}
                    <span className="text-red-500">*</span>
                </Label>
                <Input
                    id="form-name"
                    value={data.name}
                    onChange={(e) => setData('name', e.target.value)}
                    dir="ltr"
                    className="h-10 text-left"
                    placeholder="tablet"
                    required
                />
                <InputError message={errors.name} />
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="form-name-dari" className="font-medium">
                    {t('drug_forms.nameDari')}
                </Label>
                <Input
                    id="form-name-dari"
                    value={data.name_dari}
                    onChange={(e) => setData('name_dari', e.target.value)}
                    dir="rtl"
                    className="h-10"
                    placeholder="قرص"
                />
                <InputError message={errors.name_dari} />
            </div>

            <div className="flex gap-2">
                <Button
                    type="submit"
                    disabled={form.processing}
                    className="h-10 flex-1 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                >
                    {isEditing ? (
                        <Check className="me-2 size-4" />
                    ) : (
                        <Plus className="me-2 size-4" />
                    )}
                    {isEditing ? t('common.update') : t('common.add')}
                </Button>
                {isEditing && (
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onCancelEdit}
                        className="h-10"
                    >
                        <X className="me-2 size-4" />
                        {t('common.cancel')}
                    </Button>
                )}
            </div>
        </form>
    );
}
