import { useForm } from '@inertiajs/react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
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
import { ShamsiDateInput } from '@/components/ui/shamsi-date-input';
import { Textarea } from '@/components/ui/textarea';
import { VISIT_PROCEDURES } from '../constants';
import type { ArchProcedures, OrthoVisit } from '../types';

interface VisitDialogProps {
    open: boolean;
    onClose: () => void;
    recordId: number | null;
    visit: OrthoVisit | null;
}

interface VisitFormData {
    visit_date: string;
    upper: ArchProcedures;
    lower: ArchProcedures;
    complications: string;
    comments: string;
    next_visit_date: string;
}

function empty(): VisitFormData {
    return {
        visit_date: '',
        upper: {},
        lower: {},
        complications: '',
        comments: '',
        next_visit_date: '',
    };
}

/**
 * Add / edit one orthodontic visit — the page-4 procedure grid. Each procedure
 * column (bracket, wire, e-chain, …) is captured for the MAX (upper) and MAND
 * (lower) arch as two aligned rows.
 */
export function VisitDialog({
    open,
    onClose,
    recordId,
    visit,
}: VisitDialogProps) {
    const { t } = useTranslation();
    const form = useForm<VisitFormData>(empty());
    const { data, setData } = form;

    useEffect(() => {
        if (!open) {
            return;
        }

        form.clearErrors();
        form.setData(
            visit
                ? {
                      visit_date: visit.visit_date ?? '',
                      upper: visit.upper ?? {},
                      lower: visit.lower ?? {},
                      complications: visit.complications ?? '',
                      comments: visit.comments ?? '',
                      next_visit_date: visit.next_visit_date ?? '',
                  }
                : empty(),
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, visit]);

    const setArch = (arch: 'upper' | 'lower', key: string, value: string) =>
        setData(arch, { ...data[arch], [key]: value || null });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        form.transform((d) => ({
            visit_date: d.visit_date,
            upper: d.upper,
            lower: d.lower,
            complications: d.complications || null,
            comments: d.comments || null,
            next_visit_date: d.next_visit_date || null,
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(t('ortho.visit_saved'));
                onClose();
            },
        };

        if (visit) {
            form.patch(`/ortho-visits/${visit.id}`, options);
        } else if (recordId != null) {
            form.post(`/ortho-records/${recordId}/visits`, options);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="flex max-h-[94vh] flex-col sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>
                        {visit ? t('ortho.edit_visit') : t('ortho.log_visit')}
                    </DialogTitle>
                    <DialogDescription>
                        {t('ortho.visit_grid_desc')}
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={handleSubmit}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pe-1">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label>
                                    {t('ortho.visit_date')}{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <ShamsiDateInput
                                    value={data.visit_date}
                                    onChange={(v) => setData('visit_date', v)}
                                    className="h-10 w-full"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>{t('ortho.next_visit_date')}</Label>
                                <ShamsiDateInput
                                    value={data.next_visit_date}
                                    onChange={(v) =>
                                        setData('next_visit_date', v)
                                    }
                                    className="h-10 w-full"
                                />
                            </div>
                        </div>

                        {/* Procedure grid: column per procedure, MAX/MAND rows */}
                        <div className="overflow-x-auto rounded-xl border border-border/50">
                            <table className="w-full min-w-max border-collapse text-sm">
                                <thead>
                                    <tr className="bg-muted/50">
                                        <th className="sticky start-0 z-10 bg-muted/50 px-3 py-2 text-start text-xs font-semibold">
                                            {t('ortho.arch')}
                                        </th>
                                        {VISIT_PROCEDURES.map((key) => (
                                            <th
                                                key={key}
                                                className="px-2 py-2 text-start text-xs font-semibold whitespace-nowrap"
                                            >
                                                {t(`ortho.proc.${key}`)}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {(['upper', 'lower'] as const).map(
                                        (arch) => (
                                            <tr
                                                key={arch}
                                                className="border-t border-border/50"
                                            >
                                                <td className="sticky start-0 z-10 bg-card px-3 py-1.5 text-xs font-semibold">
                                                    {t(`ortho.${arch}_arch`)}
                                                </td>
                                                {VISIT_PROCEDURES.map((key) => (
                                                    <td
                                                        key={key}
                                                        className="px-1 py-1"
                                                    >
                                                        <Input
                                                            value={
                                                                data[arch][
                                                                    key
                                                                ] ?? ''
                                                            }
                                                            onChange={(e) =>
                                                                setArch(
                                                                    arch,
                                                                    key,
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            className="h-8 w-24 text-xs"
                                                        />
                                                    </td>
                                                ))}
                                            </tr>
                                        ),
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label>{t('ortho.complications')}</Label>
                                <Textarea
                                    value={data.complications}
                                    onChange={(e) =>
                                        setData('complications', e.target.value)
                                    }
                                    rows={2}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>{t('ortho.comments')}</Label>
                                <Textarea
                                    value={data.comments}
                                    onChange={(e) =>
                                        setData('comments', e.target.value)
                                    }
                                    rows={2}
                                />
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="gap-2 border-t pt-3">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            type="submit"
                            disabled={form.processing || !data.visit_date}
                            className="bg-blue-600 text-white shadow-sm hover:bg-blue-700"
                        >
                            {visit
                                ? t('ortho.update_visit')
                                : t('ortho.save_visit')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default VisitDialog;
