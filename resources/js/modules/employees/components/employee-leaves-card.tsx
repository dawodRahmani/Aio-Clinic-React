import { router } from '@inertiajs/react';
import { CalendarDays, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { ShamsiDateInput } from '@/components/ui/shamsi-date-input';
import { Textarea } from '@/components/ui/textarea';
import { formatShamsiDate } from '@/lib/date';
import { cn } from '@/lib/utils';
import type { EmployeeLeave } from '../types';

function todayLocalISO(): string {
    const d = new Date();

    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

interface Props {
    employeeId: number;
    leaves: EmployeeLeave[];
}

const typeStyles: Record<string, { className: string }> = {
    paid: { className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 border-emerald-300' },
    unpaid: { className: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200 border-red-300' },
};

interface LeaveForm {
    leave_type: 'paid' | 'unpaid';
    start_date: string;
    end_date: string;
    reason: string;
    notes: string;
}

const defaultForm = (): LeaveForm => ({
    leave_type: 'paid',
    start_date: todayLocalISO(),
    end_date: todayLocalISO(),
    reason: '',
    notes: '',
});

export function EmployeeLeavesCard({ employeeId, leaves }: Props) {
    const { t } = useTranslation();
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingLeave, setEditingLeave] = useState<EmployeeLeave | null>(null);
    const [form, setForm] = useState<LeaveForm>(defaultForm());

    const totalUnpaidDays = leaves.filter((l) => l.leave_type === 'unpaid').reduce((s, l) => s + l.days, 0);

    const openAdd = () => {
        setEditingLeave(null);
        setForm(defaultForm());
        setDialogOpen(true);
    };

    const openEdit = (leave: EmployeeLeave) => {
        setEditingLeave(leave);
        setForm({
            leave_type: leave.leave_type,
            start_date: leave.start_date,
            end_date: leave.end_date,
            reason: leave.reason ?? '',
            notes: leave.notes ?? '',
        });
        setDialogOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingLeave) {
            router.patch(`/employee-leaves/${editingLeave.id}`, { ...form }, {
                onSuccess: () => setDialogOpen(false),
            });
        } else {
            router.post(`/employees/${employeeId}/leaves`, { ...form }, {
                onSuccess: () => {
                    setDialogOpen(false);
                    setForm(defaultForm());
                },
            });
        }
    };

    const handleDelete = (leaveId: number) => {
        if (!confirm(t('leaves.deleteConfirm'))) {
return;
}

        router.delete(`/employee-leaves/${leaveId}`);
    };

    return (
        <>
            <Card>
                <CardHeader className="flex-row items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
                            <CalendarDays className="size-4" />
                        </div>
                        <div>
                            <CardTitle className="text-base">{t('leaves.title')}</CardTitle>
                            {totalUnpaidDays > 0 && (
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    {t('leaves.totalUnpaidDays')}:{' '}
                                    <span className="font-bold text-red-600 dark:text-red-400">{totalUnpaidDays}</span>
                                </p>
                            )}
                        </div>
                    </div>
                    <Button
                        size="sm"
                        onClick={openAdd}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                        <Plus className="size-4 me-1" />
                        {t('leaves.addLeave')}
                    </Button>
                </CardHeader>
                <CardContent>
                    {leaves.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-6">
                            {t('leaves.empty')}
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-muted-foreground">
                                        <th className="text-start py-2 font-medium">{t('leaves.type')}</th>
                                        <th className="text-start py-2 font-medium">{t('leaves.startDate')}</th>
                                        <th className="text-start py-2 font-medium">{t('leaves.endDate')}</th>
                                        <th className="text-start py-2 font-medium">{t('leaves.days')}</th>
                                        <th className="text-start py-2 font-medium">{t('leaves.reason')}</th>
                                        <th className="text-start py-2 font-medium w-20"></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {leaves.map((l) => (
                                        <tr key={l.id} className="border-b last:border-0">
                                            <td className="py-2">
                                                <Badge className={cn('border', typeStyles[l.leave_type]?.className)}>
                                                    {t(`leaves.type_${l.leave_type}`)}
                                                </Badge>
                                            </td>
                                            <td className="py-2">{formatShamsiDate(l.start_date)}</td>
                                            <td className="py-2">{formatShamsiDate(l.end_date)}</td>
                                            <td className="py-2 font-medium">{l.days}</td>
                                            <td className="py-2 text-muted-foreground">{l.reason || '—'}</td>
                                            <td className="py-2">
                                                <div className="flex gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => openEdit(l)}
                                                        className="size-8 p-0"
                                                    >
                                                        <Pencil className="size-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleDelete(l.id)}
                                                        className="size-8 p-0 text-destructive hover:text-destructive"
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editingLeave ? t('leaves.editLeave') : t('leaves.addLeave')}</DialogTitle>
                        <DialogDescription>{t('leaves.addLeaveDesc')}</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label>{t('leaves.type')} *</Label>
                            <Select
                                value={form.leave_type}
                                onValueChange={(v) => setForm({ ...form, leave_type: v as 'paid' | 'unpaid' })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="paid">{t('leaves.type_paid')}</SelectItem>
                                    <SelectItem value="unpaid">{t('leaves.type_unpaid')}</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label>{t('leaves.startDate')} *</Label>
                                <ShamsiDateInput
                                    value={form.start_date}
                                    onChange={(val) => setForm({ ...form, start_date: val })}
                                    className="w-full"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>{t('leaves.endDate')} *</Label>
                                <ShamsiDateInput
                                    value={form.end_date}
                                    onChange={(val) => setForm({ ...form, end_date: val })}
                                    className="w-full"
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label>{t('leaves.reason')}</Label>
                            <Input
                                value={form.reason}
                                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                                placeholder={t('leaves.reasonPlaceholder')}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>{t('leaves.notes')}</Label>
                            <Textarea
                                value={form.notes}
                                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                                rows={2}
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                                {t('common.cancel')}
                            </Button>
                            <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white">
                                {t('common.save')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}
