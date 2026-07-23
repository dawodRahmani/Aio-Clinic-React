import { useForm } from '@inertiajs/react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { Drug, DrugForm } from '@/modules/prescriptions/types';

interface DrugFormDialogProps {
    open: boolean;
    onClose: () => void;
    drug?: Drug | null;
    forms: DrugForm[];
}

/** Sentinel for "no form selected" (shadcn Select rejects empty values). */
const NO_FORM = '__none__';

type DrugFormData = {
    name: string;
    generic_name: string;
    form: string;
    strength: string;
};

/** Add / edit dialog for the drug catalog. */
export function DrugFormDialog({
    open,
    onClose,
    drug,
    forms,
}: DrugFormDialogProps) {
    const { t } = useTranslation();
    const isEditing = !!drug;

    const form = useForm<DrugFormData>({
        name: '',
        generic_name: '',
        form: '',
        strength: '',
    });
    const { data, setData, errors } = form;

    useEffect(() => {
        if (!open) {
            return;
        }

        form.clearErrors();
        form.setData({
            name: drug?.name ?? '',
            generic_name: drug?.generic_name ?? '',
            form: drug?.form ?? '',
            strength: drug?.strength ?? '',
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [drug, open]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onClose();
            },
        };

        if (isEditing && drug) {
            form.patch(`/prescription/drugs/${drug.id}`, options);
        } else {
            form.post('/prescription/drugs', options);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="text-lg">
                        {isEditing ? t('drugs.editDrug') : t('drugs.addDrug')}
                    </DialogTitle>
                    <DialogDescription>
                        {isEditing
                            ? t('drugs.editDrugDesc')
                            : t('drugs.addDrugDesc')}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-2 space-y-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="drug-name" className="font-medium">
                            {t('drugs.brandName')}{' '}
                            <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="drug-name"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            required
                            className="h-10"
                        />
                        <InputError message={errors.name} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="drug-generic" className="font-medium">
                            {t('drugs.genericName')}
                        </Label>
                        <Input
                            id="drug-generic"
                            value={data.generic_name}
                            onChange={(e) =>
                                setData('generic_name', e.target.value)
                            }
                            className="h-10"
                        />
                        <InputError message={errors.generic_name} />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('drugs.form')}
                            </Label>
                            <Select
                                value={data.form === '' ? NO_FORM : data.form}
                                onValueChange={(val) =>
                                    setData('form', val === NO_FORM ? '' : val)
                                }
                            >
                                <SelectTrigger className="h-10 w-full">
                                    <SelectValue
                                        placeholder={t('drugs.selectForm')}
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={NO_FORM}>—</SelectItem>
                                    {forms.map((f) => {
                                        const value = f.name_dari || f.name;

                                        return (
                                            <SelectItem
                                                key={f.id}
                                                value={value}
                                            >
                                                {value}
                                            </SelectItem>
                                        );
                                    })}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.form} />
                        </div>

                        <div className="space-y-1.5">
                            <Label
                                htmlFor="drug-strength"
                                className="font-medium"
                            >
                                {t('drugs.strength')}
                            </Label>
                            <Input
                                id="drug-strength"
                                value={data.strength}
                                onChange={(e) =>
                                    setData('strength', e.target.value)
                                }
                                dir="ltr"
                                className="h-10 text-left"
                                placeholder="500mg"
                            />
                            <InputError message={errors.strength} />
                        </div>
                    </div>

                    <DialogFooter className="gap-2 pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            type="submit"
                            disabled={form.processing}
                            className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                        >
                            {t('common.save')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
