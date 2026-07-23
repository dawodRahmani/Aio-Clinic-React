import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, Printer } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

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
    shift_name: string | null;
}

interface AbsenceRec {
    employee_id: number;
    date: string;
}

interface LeaveRec {
    employee_id: number;
    leave_type: 'paid' | 'unpaid';
    start_date: string;
    end_date: string;
}

interface Clinic {
    name: string;
    address: string;
    phone: string;
}

interface Props extends Record<string, unknown> {
    month: string;
    monthLabel: string;
    days: DayInfo[];
    employees: EmployeeRow[];
    absences: AbsenceRec[];
    leaves: LeaveRec[];
    clinic: Clinic;
    logoUrl?: string | null;
}

export default function AttendancePrintPage() {
    const { t } = useTranslation();
    const { month, monthLabel, days, employees, absences, leaves, clinic, logoUrl } = usePage<Props>().props;
    const showLogo = !!logoUrl;
    const showAddress = !!clinic?.address;
    const showPhone = !!clinic?.phone;

    useEffect(() => {
        document.body.classList.add('attendance-print-body');

        return () => document.body.classList.remove('attendance-print-body');
    }, []);

    const absSet = new Set(absences.map((a) => `${a.employee_id}|${a.date}`));
    const leaveFor = (employeeId: number, date: string): LeaveRec | null =>
        leaves.find((l) => l.employee_id === employeeId && date >= l.start_date && date <= l.end_date) ?? null;

    return (
        <div className="attendance-print-screen min-h-screen bg-slate-100 dark:bg-background py-8 px-4">
            <Head title={`${t('attendance.title')} — ${monthLabel}`} />

            {/* Controls — hidden in print */}
            <div
                className="attendance-print-controls mx-auto mb-4 flex items-center justify-between print:hidden"
                style={{ width: '297mm', maxWidth: '100%' }}
            >
                <Button variant="outline" size="sm" asChild>
                    <Link href={`/attendance?month=${month}`}>
                        <ArrowRight className="size-4 me-2" />
                        {t('attendance.backToAttendance')}
                    </Link>
                </Button>
                <Button
                    onClick={() => window.print()}
                    className="bg-sky-600 hover:bg-sky-700 text-white shadow-md shadow-sky-500/20"
                >
                    <Printer className="size-4 me-2" />
                    {t('attendance.printSheet')}
                </Button>
            </div>

            {/* A4 landscape sheet */}
            <div className="attendance-sheet mx-auto bg-white text-slate-900 shadow-xl print:shadow-none border border-slate-200 print:border-0 overflow-hidden">
                <header className="relative px-8 pt-4 pb-3 text-center border-b-2 border-sky-600">
                    <div className="flex items-center justify-center gap-3">
                        {showLogo && (
                            <div className="size-10 rounded-md bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                                <img src={logoUrl!} alt={clinic.name} className="size-full object-contain p-1" />
                            </div>
                        )}
                        <h1 className="text-xl font-black text-slate-900 leading-tight">{clinic.name}</h1>
                    </div>

                    {(showAddress || showPhone) && (
                        <p className="text-[11px] text-slate-600 mt-1">
                            {showAddress && <span>{clinic.address}</span>}
                            {showAddress && showPhone && <span className="mx-1">·</span>}
                            {showPhone && <span dir="ltr">{clinic.phone}</span>}
                        </p>
                    )}

                    <div className="absolute top-1/2 end-8 -translate-y-1/2 flex items-center gap-2">
                        <span className="inline-block bg-sky-600 text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.15em]">
                            {t('attendance.title')}
                        </span>
                        <span className="font-bold text-base text-slate-700">{monthLabel}</span>
                    </div>
                </header>

                <div className="px-4 py-5">
                    {employees.length === 0 ? (
                        <p className="text-center text-slate-500 py-10">{t('attendance.noEmployees')}</p>
                    ) : (
                        <table className="w-full text-[10px] border-collapse">
                            <thead>
                                <tr className="bg-slate-100 text-slate-700">
                                    <th className="border border-slate-300 px-1 py-1.5 text-center font-bold w-7">#</th>
                                    <th className="border border-slate-300 px-2 py-1.5 text-start font-bold">
                                        {t('salaries.employeeName')}
                                    </th>
                                    {days.map((d) => (
                                        <th
                                            key={d.day}
                                            className={`border border-slate-300 px-0.5 py-1 text-center font-bold ${
                                                d.is_weekly_off || d.holiday_name ? 'bg-slate-200 text-slate-500' : ''
                                            }`}
                                            title={d.holiday_name ?? undefined}
                                        >
                                            <div className="tabular-nums">{d.day}</div>
                                            <div className="text-[8px] font-normal text-slate-500">
                                                {t(`attendance.wd_${d.weekday}`)}
                                            </div>
                                        </th>
                                    ))}
                                    <th className="border border-slate-300 px-1 py-1.5 text-center font-bold w-12">
                                        {t('attendance.absent')}
                                    </th>
                                    <th className="border border-slate-300 px-1 py-1.5 text-center font-bold w-12">
                                        {t('attendance.onLeave')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {employees.map((emp, idx) => {
                                    let absentCount = 0;
                                    let leaveCount = 0;

                                    const cells = days.map((d) => {
                                        const dayOff = d.is_weekly_off || !!d.holiday_name;
                                        const absent = absSet.has(`${emp.id}|${d.date}`);
                                        const leave = leaveFor(emp.id, d.date);

                                        let mark = '✓';
                                        let cls = 'text-emerald-700';

                                        if (dayOff) {
                                            mark = '—';
                                            cls = 'bg-slate-100 text-slate-400';
                                        } else if (leave) {
                                            mark = 'م';
                                            cls = 'bg-blue-50 text-blue-700 font-bold';
                                            leaveCount++;
                                        } else if (absent) {
                                            mark = 'غ';
                                            cls = 'bg-rose-50 text-rose-700 font-bold';
                                            absentCount++;
                                        }

                                        return (
                                            <td
                                                key={d.day}
                                                className={`border border-slate-300 text-center py-1 ${cls}`}
                                            >
                                                {mark}
                                            </td>
                                        );
                                    });

                                    return (
                                        <tr key={emp.id}>
                                            <td className="border border-slate-300 text-center py-1 tabular-nums">
                                                {idx + 1}
                                            </td>
                                            <td className="border border-slate-300 px-2 py-1">
                                                <span className="font-semibold">{emp.name}</span>
                                                {emp.shift_name && (
                                                    <span className="text-slate-500"> · {emp.shift_name}</span>
                                                )}
                                            </td>
                                            {cells}
                                            <td className="border border-slate-300 text-center py-1 font-bold tabular-nums text-rose-700">
                                                {absentCount || '—'}
                                            </td>
                                            <td className="border border-slate-300 text-center py-1 font-bold tabular-nums text-blue-700">
                                                {leaveCount || '—'}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}

                    {/* Legend */}
                    <p className="mt-3 text-[10px] text-slate-500">
                        ✓ {t('attendance.present')} · غ {t('attendance.absent')} · م {t('attendance.onLeave')} · — {t('attendance.dayOff')}
                    </p>
                </div>

                {/* Footer signatures */}
                <section className="attendance-signatures px-8 pt-8 pb-6 grid grid-cols-2 gap-12">
                    <div className="text-center">
                        <div className="border-t-2 border-slate-400 pt-2">
                            <p className="text-sm font-semibold text-slate-700">{t('attendance.preparedBy')}</p>
                        </div>
                    </div>
                    <div className="text-center">
                        <div className="border-t-2 border-slate-400 pt-2">
                            <p className="text-sm font-semibold text-slate-700">{t('attendance.approvedBy')}</p>
                        </div>
                    </div>
                </section>
            </div>

            <style>{`
                .attendance-sheet {
                    width: 297mm;
                    min-height: 210mm;
                    max-width: 100%;
                    display: flex;
                    flex-direction: column;
                }

                @page {
                    size: A4 landscape;
                    margin: 8mm;
                }

                @media print {
                    html, body {
                        margin: 0 !important;
                        padding: 0 !important;
                        background: white !important;
                    }

                    body.attendance-print-body .attendance-print-screen {
                        padding: 0 !important;
                        background: white !important;
                        min-height: 0 !important;
                    }

                    body.attendance-print-body .attendance-sheet {
                        width: 100% !important;
                        min-height: 0 !important;
                        max-width: none !important;
                        margin: 0 !important;
                        border: 0 !important;
                        box-shadow: none !important;
                        background: white !important;
                        display: block !important;
                    }

                    body.attendance-print-body .attendance-sheet thead {
                        display: table-header-group;
                    }

                    body.attendance-print-body .attendance-sheet tbody tr {
                        page-break-inside: avoid;
                        break-inside: avoid;
                    }

                    body.attendance-print-body .attendance-signatures {
                        page-break-inside: avoid;
                        break-inside: avoid;
                    }

                    body.attendance-print-body .attendance-sheet,
                    body.attendance-print-body .attendance-sheet * {
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                        color-adjust: exact !important;
                    }
                }
            `}</style>
        </div>
    );
}
