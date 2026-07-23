import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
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
import { toEnglishDigits } from '@/lib/persian-digits';
import type { Drug, PrescriptionItemInput } from '../../types';

/** Radix Select forbids empty item values — sentinel for "no instructions". */
const NONE_VALUE = '__none__';
const OTHER_VALUE = 'Other';

const DEFAULT_FREQUENCY = 'Three times daily';
const DEFAULT_DURATION = '7 days';

interface DrugModalProps {
    open: boolean;
    onClose: () => void;
    /** Catalog drug being added, or null for a fully custom drug. */
    drug: Drug | null;
    /** Prefill for the custom drug name (the search query). */
    initialName?: string;
    frequencies: string[];
    durations: string[];
    instructionOptions: string[];
    onAdd: (item: PrescriptionItemInput) => void;
}

/**
 * Dose / frequency / duration / instructions picker shown after choosing
 * a drug (or "+" for a custom one) — DCMIS drug-add modal parity.
 */
export function DrugModal({
    open,
    onClose,
    drug,
    initialName = '',
    frequencies,
    durations,
    instructionOptions,
    onAdd,
}: DrugModalProps) {
    const { t } = useTranslation();

    const isCustom = drug === null;

    const [name, setName] = useState('');
    const [strength, setStrength] = useState('');
    const [form, setForm] = useState('');
    const [dosage, setDosage] = useState('1');
    const [frequency, setFrequency] = useState(DEFAULT_FREQUENCY);
    const [duration, setDuration] = useState(DEFAULT_DURATION);
    const [instructions, setInstructions] = useState(NONE_VALUE);
    const [customInstructions, setCustomInstructions] = useState('');

    // Reset the fields every time the modal opens (for a new drug) —
    // render-time state adjustment (no effect needed).
    const [prevOpen, setPrevOpen] = useState(open);

    if (open !== prevOpen) {
        setPrevOpen(open);

        if (open) {
            setName(drug ? drug.name : initialName);
            setStrength(drug?.strength ?? '');
            setForm(drug?.form ?? '');
            setDosage('1');
            setFrequency(
                frequencies.includes(DEFAULT_FREQUENCY)
                    ? DEFAULT_FREQUENCY
                    : (frequencies[0] ?? ''),
            );
            setDuration(
                durations.includes(DEFAULT_DURATION)
                    ? DEFAULT_DURATION
                    : (durations[0] ?? ''),
            );
            setInstructions(NONE_VALUE);
            setCustomInstructions('');
        }
    }

    const canAdd = name.trim() !== '' && dosage.trim() !== '';

    const handleAdd = () => {
        if (!canAdd) {
            return;
        }

        const note =
            instructions === NONE_VALUE
                ? ''
                : instructions === OTHER_VALUE
                  ? customInstructions.trim()
                  : instructions;

        onAdd({
            medicine_name: name.trim(),
            strength: strength.trim(),
            form: form.trim(),
            dosage: toEnglishDigits(dosage.trim()),
            frequency,
            duration,
            note,
        });
        onClose();
    };

    return (
        <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
            <DialogContent className="sm:max-w-md" dir="ltr">
                <DialogHeader className="text-left">
                    <DialogTitle className="text-emerald-800 dark:text-emerald-300">
                        {isCustom ? t('prescription.customDrug') : drug?.name}
                    </DialogTitle>
                    <DialogDescription>
                        {isCustom
                            ? t('prescription.customDrugHint')
                            : [drug?.form, drug?.strength]
                                  .filter(Boolean)
                                  .join(' ')}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-3">
                    {isCustom && (
                        <div className="grid grid-cols-3 gap-2">
                            <div className="col-span-3">
                                <Input
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder={t(
                                        'prescription.drugNamePlaceholder',
                                    )}
                                />
                            </div>
                            <Input
                                value={strength}
                                onChange={(e) => setStrength(e.target.value)}
                                placeholder={t(
                                    'prescription.strengthPlaceholder',
                                )}
                            />
                            <div className="col-span-2">
                                <Input
                                    value={form}
                                    onChange={(e) => setForm(e.target.value)}
                                    placeholder={t(
                                        'prescription.formPlaceholder',
                                    )}
                                />
                            </div>
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">
                            {t('prescription.dose')}
                        </Label>
                        <Input
                            value={dosage}
                            onChange={(e) => setDosage(e.target.value)}
                            placeholder={t('prescription.dosePlaceholder')}
                            autoFocus
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">
                                {t('prescription.frequency')}
                            </Label>
                            <Select
                                value={frequency}
                                onValueChange={setFrequency}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {frequencies.map((option) => (
                                        <SelectItem key={option} value={option}>
                                            {option}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">
                                {t('prescription.duration')}
                            </Label>
                            <Select
                                value={duration}
                                onValueChange={setDuration}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {durations.map((option) => (
                                        <SelectItem key={option} value={option}>
                                            {option}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">
                            {t('prescription.instructions')}
                        </Label>
                        <Select
                            value={instructions}
                            onValueChange={setInstructions}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {instructionOptions.map((option) => (
                                    <SelectItem
                                        key={
                                            option === '' ? NONE_VALUE : option
                                        }
                                        value={
                                            option === '' ? NONE_VALUE : option
                                        }
                                    >
                                        {option === ''
                                            ? t('prescription.none')
                                            : option}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {instructions === OTHER_VALUE && (
                            <Input
                                value={customInstructions}
                                onChange={(e) =>
                                    setCustomInstructions(e.target.value)
                                }
                                placeholder={t(
                                    'prescription.customInstructionsPlaceholder',
                                )}
                                className="mt-2"
                            />
                        )}
                    </div>
                </div>

                <div className="flex gap-2">
                    <Button
                        type="button"
                        onClick={handleAdd}
                        disabled={!canAdd}
                        className="flex-1 bg-emerald-700 text-white hover:bg-emerald-600"
                    >
                        {t('prescription.addToPrescription')}
                    </Button>
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={onClose}
                        className="flex-1"
                    >
                        {t('common.cancel')}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
