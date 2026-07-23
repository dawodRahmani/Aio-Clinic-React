import { Head, router, usePage } from '@inertiajs/react';
import { CalendarCheck, CalendarOff, Clock, Pencil, Plus, Printer, Trash2, UserX } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ShamsiDateInput } from '@/components/ui/shamsi-date-input';
import { ShamsiMonthInput } from '@/components/ui/shamsi-month-input';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

interface DayInfo {
    day: number;
    date: string;
    weekday: string;
    is_weekly_off: boolean;
    holiday_name: string | null;
}

interface EmployeeRow {
    id: number;
    name: string;
    father_name: string;
    role: string;
    base_salary: number;
    photo_url: string | null;
    shift_id: number | null;
    shift_name: string | null;
    hire_date: string | null;
}

interface AbsenceRec {
    id: number;
    employee_id: number;
    date: string;
    status: string;
    notes: string | null;
}

interface LeaveRec {
    employee_id: number;
    leave_type: 'paid' | 'unpaid';
    start_date: string;
    end_date: string;
}

interface ShiftRec {
    id: number;
    name: string;
    start_time: string;
    end_time: string;
    is_active: boolean;
    employees_count: number;
}

interface HolidayRec {
    id: number;
    name: string;
    date: string;
    date_shamsi: string;
}

interface Props extends Record<string, unknown> {
    month: string;
    monthLabel: string;
    days: DayInfo[];
    today: string;
    employees: EmployeeRow[];
    absences: AbsenceRec[];
    leaves: LeaveRec[];
    shifts: ShiftRec[];
    holidays: HolidayRec[];
    weeklyOffDays: string[];
}

const WEEKDAY_KEYS = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday'] as const;

function formatPrice(amount: number): string {
    return `${amount.toLocaleString()} ؋`;
}

type Tab = 'grid' | 'shifts' | 'holidays';

export default function AttendancePage() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { month, monthLabel, days, today, employees, absences, leaves, shifts, holidays, weeklyOffDays } =
        usePage<Props>().props;

    const canManage = can('attendance.manage');
    const [tab, setTab] = useState<Tab>('grid');

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('sidebar.attendance'), href: '/attendance' },
    ];

    const handleMonthChange = (newMonth: string) => {
        router.get('/attendance', { month: newMonth }, { preserveState: true, preserveScroll: true });
    };

    const tabs: { key: Tab; label: string; icon: typeof CalendarCheck }[] = [
        { key: 'grid', label: t('attendance.tabAttendance'), icon: CalendarCheck },
        { key: 'shifts', label: t('shifts.title'), icon: Clock },
        { key: 'holidays', label: t('holidays.title'), icon: CalendarOff },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('attendance.title')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md">
                            <CalendarCheck className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">{t('attendance.title')}</h1>
                            <p className="text-sm text-muted-foreground">{t('attendance.subtitle')}</p>
                        </div>
                    </div>

                    {tab === 'grid' && (
                        <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">{t('salaries.month')}:</span>
                                <ShamsiMonthInput value={month} onChange={handleMonthChange} className="w-40" />
                            </div>
                            <Button
                                variant="outline"
                                onClick={() => window.open(`/attendance/print?month=${month}`, '_blank')}
                            >
                                <Printer className="size-4 me-2" />
                                {t('attendance.printSheet')}
                            </Button>
                        </div>
                    )}
                </div>

                {/* Tabs */}
                <div className="flex items-center gap-1 border-b">
                    {tabs.map(({ key, label, icon: Icon }) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setTab(key)}
                            className={cn(
                                'flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
                                tab === key
                                    ? 'border-sky-600 text-sky-700 dark:text-sky-400'
                                    : 'border-transparent text-muted-foreground hover:text-foreground',
                            )}
                        >
                            <Icon className="size-4" />
                            {label}
                        </button>
                    ))}
                </div>

                {tab === 'grid' && (
                    <AttendanceGrid
                        monthLabel={monthLabel}
                        days={days}
                        today={today}
                        employees={employees}
                        absences={absences}
                        leaves={leaves}
                        canManage={canManage}
                    />
                )}
                {tab === 'shifts' && <ShiftsTab shifts={shifts} canManage={canManage} />}
                {tab === 'holidays' && (
                    <HolidaysTab holidays={holidays} weeklyOffDays={weeklyOffDays} canManage={canManage} />
                )}
            </div>
        </AppLayout>
    );
}

// ── Attendance grid ─────────────────────────────────────────────

function AttendanceGrid({
    monthLabel,
    days,
    today,
    employees,
    absences,
    leaves,
    canManage,
}: {
    monthLabel: string;
    days: DayInfo[];
    today: string;
    employees: EmployeeRow[];
    absences: AbsenceRec[];
    leaves: LeaveRec[];
    canManage: boolean;
}) {
    const { t } = useTranslation();
    const [pendingKey, setPendingKey] = useState<string | null>(null);

    const absMap = useMemo(() => {
        const map = new Map<string, AbsenceRec>();

        for (const a of absences) {
            map.set(`${a.employee_id}|${a.date}`, a);
        }

        return map;
    }, [absences]);

    const leaveFor = (employeeId: number, date: string): LeaveRec | null =>
        leaves.find((l) => l.employee_id === employeeId && date >= l.start_date && date <= l.end_date) ?? null;

    const toggle = (employee: EmployeeRow, day: DayInfo) => {
        const key = `${employee.id}|${day.date}`;
        const existing = absMap.get(key);
        setPendingKey(key);
        const opts = {
            preserveScroll: true,
            preserveState: true,
            onFinish: () => setPendingKey(null),
        };

        if (existing) {
            router.delete(`/attendance/${existing.id}`, opts);
        } else {
            router.post('/attendance', { employee_id: employee.id, date: day.date }, opts);
        }
    };

    if (employees.length === 0) {
        return (
            <Card className="p-12 text-center">
                <UserX className="size-12 mx-auto text-muted-foreground/50 mb-3" />
                <p className="text-sm text-muted-foreground">{t('attendance.noEmployees')}</p>
            </Card>
        );
    }

    return (
        <div className="space-y-3">
            {/* Legend */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                    <span className="size-3 rounded-sm bg-emerald-100 border border-emerald-300 dark:bg-emerald-950/40" />
                    {t('attendance.present')}
                </span>
                <span className="flex items-center gap-1.5">
                    <span className="size-3 rounded-sm bg-rose-500" />
                    {t('attendance.absent')}
                </span>
                <span className="flex items-center gap-1.5">
                    <span className="size-3 rounded-sm bg-blue-200 border border-blue-300 dark:bg-blue-950/60" />
                    {t('attendance.onLeave')}
                </span>
                <span className="flex items-center gap-1.5">
                    <span className="size-3 rounded-sm bg-muted border" />
                    {t('attendance.dayOff')}
                </span>
                {canManage && <span className="ms-auto">{t('attendance.clickHint')}</span>}
            </div>

            <div className="rounded-xl border bg-card overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="text-xs border-collapse w-full">
                        <thead>
                            <tr className="bg-muted/50">
                                <th className="sticky start-0 z-10 bg-muted text-start p-2 font-medium min-w-44 border-e">
                                    {t('salaries.employeeName')} — {monthLabel}
                                </th>
                                {days.map((d) => (
                                    <th
                                        key={d.day}
                                        className={cn(
                                            'p-1 text-center font-medium min-w-8 border-s',
                                            (d.is_weekly_off || d.holiday_name) && 'bg-muted text-muted-foreground',
                                            d.date === today && 'bg-sky-100 dark:bg-sky-950/50',
                                        )}
                                        title={d.holiday_name ?? (d.is_weekly_off ? t('attendance.weeklyOff') : undefined)}
                                    >
                                        <div className="tabular-nums">{d.day}</div>
                                        <div className="text-[9px] text-muted-foreground">
                                            {t(`attendance.wd_${d.weekday}`)}
                                        </div>
                                    </th>
                                ))}
                                <th className="p-2 text-center font-medium min-w-20 border-s">
                                    {t('attendance.absentDays')}
                                </th>
                                <th className="p-2 text-center font-medium min-w-24 border-s">
                                    {t('attendance.projectedDeduction')}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {employees.map((emp) => {
                                let deductibleCount = 0;

                                const cells = days.map((d) => {
                                    const key = `${emp.id}|${d.date}`;
                                    const absence = absMap.get(key);
                                    const leave = leaveFor(emp.id, d.date);
                                    const dayOff = d.is_weekly_off || !!d.holiday_name;
                                    const isFuture = d.date > today;
                                    const clickable = canManage && !dayOff && !leave && !isFuture;

                                    if (absence && !dayOff && !leave) {
                                        deductibleCount++;
                                    }

                                    return (
                                        <td
                                            key={d.day}
                                            onClick={clickable ? () => toggle(emp, d) : undefined}
                                            title={
                                                leave
                                                    ? t(`leaves.type_${leave.leave_type}`)
                                                    : d.holiday_name ?? (d.is_weekly_off ? t('attendance.weeklyOff') : absence?.notes ?? undefined)
                                            }
                                            className={cn(
                                                'border-s h-9 text-center align-middle select-none',
                                                dayOff && 'bg-muted/70',
                                                leave && 'bg-blue-100 dark:bg-blue-950/50',
                                                !dayOff && !leave && !absence && !isFuture && 'bg-emerald-50/60 dark:bg-emerald-950/20',
                                                absence && 'bg-rose-500 text-white font-bold',
                                                isFuture && !dayOff && !leave && 'bg-background',
                                                clickable && 'cursor-pointer hover:ring-2 hover:ring-inset hover:ring-sky-400',
                                                pendingKey === key && 'opacity-50',
                                            )}
                                        >
                                            {absence ? '✗' : leave ? '◆' : dayOff ? '—' : isFuture ? '' : '✓'}
                                        </td>
                                    );
                                });

                                const projected =
                                    deductibleCount > 0
                                        ? Math.round((emp.base_salary / days.length) * deductibleCount)
                                        : 0;

                                return (
                                    <tr key={emp.id} className="border-t hover:bg-muted/20">
                                        <td className="sticky start-0 z-10 bg-card p-2 border-e">
                                            <div className="flex items-center gap-2">
                                                {emp.photo_url ? (
                                                    <img
                                                        src={emp.photo_url}
                                                        alt={emp.name}
                                                        className="size-7 rounded-full object-cover shrink-0"
                                                    />
                                                ) : (
                                                    <div className="size-7 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold shrink-0">
                                                        {emp.name.slice(0, 2)}
                                                    </div>
                                                )}
                                                <div className="min-w-0">
                                                    <div className="font-medium truncate">{emp.name}</div>
                                                    <div className="text-[10px] text-muted-foreground truncate">
                                                        {emp.shift_name ?? emp.role}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        {cells}
                                        <td className="border-s text-center tabular-nums font-semibold">
                                            {deductibleCount > 0 ? (
                                                <Badge className="bg-rose-100 text-rose-700 border border-rose-300 dark:bg-rose-950/40 dark:text-rose-300">
                                                    {deductibleCount}
                                                </Badge>
                                            ) : (
                                                '—'
                                            )}
                                        </td>
                                        <td className="border-s text-center tabular-nums text-rose-700 dark:text-rose-400">
                                            {projected > 0 ? formatPrice(projected) : '—'}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            <p className="text-xs text-muted-foreground">{t('attendance.deductionHint')}</p>
        </div>
    );
}

// ── Shifts tab ──────────────────────────────────────────────────

function ShiftsTab({ shifts, canManage }: { shifts: ShiftRec[]; canManage: boolean }) {
    const { t } = useTranslation();
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<ShiftRec | null>(null);

    const handleDelete = (shift: ShiftRec) => {
        if (!confirm(t('shifts.deleteConfirm'))) {
return;
}

        router.delete(`/shifts/${shift.id}`, { preserveScroll: true });
    };

    return (
        <div className="space-y-4">
            {canManage && (
                <div className="flex justify-end">
                    <Button
                        onClick={() => {
                            setEditing(null);
                            setFormOpen(true);
                        }}
                        className="bg-sky-600 hover:bg-sky-700 text-white"
                    >
                        <Plus className="size-4 me-2" />
                        {t('shifts.addShift')}
                    </Button>
                </div>
            )}

            {shifts.length === 0 ? (
                <Card className="p-12 text-center">
                    <Clock className="size-12 mx-auto text-muted-foreground/50 mb-3" />
                    <p className="text-sm text-muted-foreground">{t('shifts.empty')}</p>
                </Card>
            ) : (
                <div className="rounded-xl border bg-card overflow-hidden">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50 border-b">
                            <tr>
                                <th className="text-start p-3 font-medium">{t('shifts.name')}</th>
                                <th className="text-center p-3 font-medium">{t('shifts.startTime')}</th>
                                <th className="text-center p-3 font-medium">{t('shifts.endTime')}</th>
                                <th className="text-center p-3 font-medium">{t('shifts.employeesCount')}</th>
                                <th className="text-center p-3 font-medium">{t('salaries.status')}</th>
                                {canManage && <th className="text-center p-3 font-medium w-24">{t('common.actions')}</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {shifts.map((s) => (
                                <tr key={s.id} className="border-b last:border-0 hover:bg-muted/30">
                                    <td className="p-3 font-medium">{s.name}</td>
                                    <td className="p-3 text-center tabular-nums" dir="ltr">{s.start_time}</td>
                                    <td className="p-3 text-center tabular-nums" dir="ltr">{s.end_time}</td>
                                    <td className="p-3 text-center tabular-nums">{s.employees_count}</td>
                                    <td className="p-3 text-center">
                                        <Badge
                                            className={cn(
                                                'border',
                                                s.is_active
                                                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-200'
                                                    : 'bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-300',
                                            )}
                                        >
                                            {s.is_active ? t('employees.active') : t('shifts.inactive')}
                                        </Badge>
                                    </td>
                                    {canManage && (
                                        <td className="p-3">
                                            <div className="flex items-center justify-center gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="size-8 p-0"
                                                    onClick={() => {
                                                        setEditing(s);
                                                        setFormOpen(true);
                                                    }}
                                                >
                                                    <Pencil className="size-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="size-8 p-0 text-destructive hover:text-destructive"
                                                    onClick={() => handleDelete(s)}
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </div>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <ShiftFormDialog open={formOpen} onClose={() => setFormOpen(false)} shift={editing} />
        </div>
    );
}

function ShiftFormDialog({ open, onClose, shift }: { open: boolean; onClose: () => void; shift: ShiftRec | null }) {
    const { t } = useTranslation();
    const [form, setForm] = useState({ name: '', start_time: '08:00', end_time: '16:00', is_active: true });

    // Sync form whenever the dialog opens for a different shift
    const [lastKey, setLastKey] = useState<string | null>(null);
    const key = open ? `${shift?.id ?? 'new'}` : null;

    if (key !== lastKey) {
        setLastKey(key);

        if (open) {
            setForm(
                shift
                    ? { name: shift.name, start_time: shift.start_time, end_time: shift.end_time, is_active: shift.is_active }
                    : { name: '', start_time: '08:00', end_time: '16:00', is_active: true },
            );
        }
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: () => onClose() };

        if (shift) {
            router.patch(`/shifts/${shift.id}`, form, opts);
        } else {
            router.post('/shifts', form, opts);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-sm">
                <DialogHeader>
                    <DialogTitle>{shift ? t('shifts.editShift') : t('shifts.addShift')}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <Label>{t('shifts.name')} *</Label>
                        <Input
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            placeholder={t('shifts.namePlaceholder')}
                            required
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label>{t('shifts.startTime')} *</Label>
                            <Input
                                type="time"
                                value={form.start_time}
                                onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                                dir="ltr"
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>{t('shifts.endTime')} *</Label>
                            <Input
                                type="time"
                                value={form.end_time}
                                onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                                dir="ltr"
                                required
                            />
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <Checkbox
                            id="shift-active"
                            checked={form.is_active}
                            onCheckedChange={(checked) => setForm({ ...form, is_active: checked === true })}
                        />
                        <Label htmlFor="shift-active" className="cursor-pointer">{t('employees.active')}</Label>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose}>
                            {t('common.cancel')}
                        </Button>
                        <Button type="submit" className="bg-sky-600 hover:bg-sky-700 text-white">
                            {t('common.save')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// ── Holidays tab ────────────────────────────────────────────────

function HolidaysTab({
    holidays,
    weeklyOffDays,
    canManage,
}: {
    holidays: HolidayRec[];
    weeklyOffDays: string[];
    canManage: boolean;
}) {
    const { t } = useTranslation();
    const [name, setName] = useState('');
    const [date, setDate] = useState('');
    const [offDays, setOffDays] = useState<string[]>(weeklyOffDays);

    const handleAdd = (e: React.FormEvent) => {
        e.preventDefault();

        if (!name.trim() || !date) {
return;
}

        router.post(
            '/holidays',
            { name, date },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setName('');
                    setDate('');
                },
            },
        );
    };

    const handleDelete = (holiday: HolidayRec) => {
        if (!confirm(t('holidays.deleteConfirm'))) {
return;
}

        router.delete(`/holidays/${holiday.id}`, { preserveScroll: true });
    };

    const toggleOffDay = (day: string) => {
        setOffDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
    };

    const saveOffDays = () => {
        router.patch('/attendance/weekly-off-days', { weekly_off_days: offDays }, { preserveScroll: true });
    };

    const offDaysChanged =
        offDays.length !== weeklyOffDays.length || offDays.some((d) => !weeklyOffDays.includes(d));

    return (
        <div className="grid gap-6 lg:grid-cols-2">
            {/* Public holidays */}
            <div className="space-y-4">
                <h2 className="font-semibold">{t('holidays.title')}</h2>

                {canManage && (
                    <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
                        <div className="space-y-1.5 flex-1 min-w-40">
                            <Label>{t('holidays.name')} *</Label>
                            <Input
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder={t('holidays.namePlaceholder')}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>{t('holidays.date')} *</Label>
                            <ShamsiDateInput value={date} onChange={setDate} />
                        </div>
                        <Button type="submit" className="bg-sky-600 hover:bg-sky-700 text-white">
                            <Plus className="size-4 me-2" />
                            {t('common.add')}
                        </Button>
                    </form>
                )}

                {holidays.length === 0 ? (
                    <Card className="p-8 text-center text-sm text-muted-foreground">{t('holidays.empty')}</Card>
                ) : (
                    <div className="rounded-xl border bg-card overflow-hidden">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/50 border-b">
                                <tr>
                                    <th className="text-start p-3 font-medium">{t('holidays.name')}</th>
                                    <th className="text-center p-3 font-medium">{t('holidays.date')}</th>
                                    {canManage && <th className="text-center p-3 font-medium w-16" />}
                                </tr>
                            </thead>
                            <tbody>
                                {holidays.map((h) => (
                                    <tr key={h.id} className="border-b last:border-0 hover:bg-muted/30">
                                        <td className="p-3 font-medium">{h.name}</td>
                                        <td className="p-3 text-center tabular-nums">{h.date_shamsi}</td>
                                        {canManage && (
                                            <td className="p-3 text-center">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="size-8 p-0 text-destructive hover:text-destructive"
                                                    onClick={() => handleDelete(h)}
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Weekly off days */}
            <div className="space-y-4">
                <h2 className="font-semibold">{t('holidays.weeklyOffTitle')}</h2>
                <Card className="p-4 space-y-3">
                    <p className="text-sm text-muted-foreground">{t('holidays.weeklyOffDesc')}</p>
                    <div className="grid grid-cols-2 gap-2">
                        {WEEKDAY_KEYS.map((day) => (
                            <label
                                key={day}
                                className={cn(
                                    'flex items-center gap-3 rounded-lg border p-3 text-sm',
                                    canManage && 'cursor-pointer hover:bg-muted/40',
                                    offDays.includes(day) && 'border-sky-400 bg-sky-50 dark:bg-sky-950/30',
                                )}
                            >
                                <Checkbox
                                    checked={offDays.includes(day)}
                                    onCheckedChange={() => canManage && toggleOffDay(day)}
                                    disabled={!canManage}
                                />
                                {t(`attendance.weekday_${day}`)}
                            </label>
                        ))}
                    </div>
                    {canManage && (
                        <div className="flex justify-end">
                            <Button
                                onClick={saveOffDays}
                                disabled={!offDaysChanged}
                                className="bg-sky-600 hover:bg-sky-700 text-white"
                            >
                                {t('common.save')}
                            </Button>
                        </div>
                    )}
                </Card>
            </div>
        </div>
    );
}
