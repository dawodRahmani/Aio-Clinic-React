import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, Printer } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { formatShamsiMonthLabel } from '@/lib/date';

interface RosterRow {
    id: number;
    employee_name: string;
    employee_father_name: string;
    employee_role: string;
    employee_phone: string;
    base_amount: number;
    bonuses: number;
    deductions: number;
    advance_deductions: number;
    leave_deductions: number;
    absence_deductions: number;
    amount: number;
    paid_amount: number;
    status: 'paid' | 'pending' | 'partial';
    payment_date: string | null;
}

interface Clinic {
    name: string;
    address: string;
    phone: string;
}

interface Totals {
    base_amount: number;
    bonuses: number;
    deductions: number;
    advance_deductions: number;
    leave_deductions: number;
    absence_deductions: number;
    amount: number;
    paid_amount: number;
}

interface Props extends Record<string, unknown> {
    month: string;
    rows: RosterRow[];
    totals: Totals;
    clinic: Clinic;
    logoUrl?: string | null;
}

const SYMBOL = '؋';

function formatPrice(amount: number): string {
    return `${amount.toLocaleString()} ${SYMBOL}`;
}

export default function PayrollRosterPage() {
    const { t, i18n } = useTranslation();
    const { month, rows, totals, clinic, logoUrl } = usePage<Props>().props;
    const showLogo = !!logoUrl;
    const showAddress = !!clinic?.address;
    const showPhone = !!clinic?.phone;

    useEffect(() => {
        document.body.classList.add('roster-body');

        return () => document.body.classList.remove('roster-body');
    }, []);

    const handlePrint = () => window.print();

    const periodLabel =
        i18n.language === 'da' ? formatShamsiMonthLabel(month) : month;

    return (
        <div className="roster-screen min-h-screen bg-slate-100 px-4 py-8 dark:bg-background">
            <Head title={`${t('payroll.roster')} — ${periodLabel}`} />

            {/* Controls — hidden in print */}
            <div
                className="roster-controls mx-auto mb-4 flex items-center justify-between print:hidden"
                style={{ width: '297mm', maxWidth: '100%' }}
            >
                <Button variant="outline" size="sm" asChild>
                    <Link href={`/payroll?month=${month}`}>
                        <ArrowRight className="me-2 size-4" />
                        {t('payroll.backToPayroll')}
                    </Link>
                </Button>
                <Button
                    onClick={handlePrint}
                    className="bg-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-700"
                >
                    <Printer className="me-2 size-4" />
                    {t('payslip.print')}
                </Button>
            </div>

            {/* A4 landscape sheet */}
            <div className="roster-sheet mx-auto overflow-hidden border border-slate-200 bg-white text-slate-900 shadow-xl print:border-0 print:shadow-none">
                {/* Header — logo + name centered, title + period pinned to the end */}
                <header className="relative border-b-2 border-emerald-600 px-8 pt-4 pb-3 text-center">
                    <div className="flex items-center justify-center gap-3">
                        {showLogo && (
                            <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-white">
                                <img
                                    src={logoUrl!}
                                    alt={clinic.name}
                                    className="size-full object-contain p-1"
                                />
                            </div>
                        )}
                        <h1 className="text-xl leading-tight font-black text-slate-900">
                            {clinic.name}
                        </h1>
                    </div>

                    {(showAddress || showPhone) && (
                        <p className="mt-1 text-[11px] text-slate-600">
                            {showAddress && <span>{clinic.address}</span>}
                            {showAddress && showPhone && (
                                <span className="mx-1">·</span>
                            )}
                            {showPhone && <span dir="ltr">{clinic.phone}</span>}
                        </p>
                    )}

                    <div className="absolute end-8 top-1/2 flex -translate-y-1/2 items-center gap-2">
                        <span className="inline-block rounded-full bg-emerald-600 px-3 py-1 text-[10px] font-bold tracking-[0.15em] text-white uppercase">
                            {t('payroll.roster')}
                        </span>
                        <span className="text-base font-bold text-slate-700">
                            {periodLabel}
                        </span>
                    </div>
                </header>

                {/* Roster table */}
                <div className="px-6 py-5">
                    {rows.length === 0 ? (
                        <p className="py-10 text-center text-slate-500">
                            {t('payroll.emptyTitle')}
                        </p>
                    ) : (
                        <table className="w-full border-collapse text-[11px]">
                            <thead>
                                <tr className="bg-slate-100 text-slate-700">
                                    <th className="w-10 border border-slate-300 px-2 py-2 text-center font-bold">
                                        #
                                    </th>
                                    <th className="border border-slate-300 px-2 py-2 text-start font-bold">
                                        {t('payroll.employee')}
                                    </th>
                                    <th className="border border-slate-300 px-2 py-2 text-start font-bold">
                                        {t('employees.fatherName')}
                                    </th>
                                    <th className="border border-slate-300 px-2 py-2 text-start font-bold">
                                        {t('payroll.role')}
                                    </th>
                                    <th className="border border-slate-300 px-2 py-2 text-end font-bold">
                                        {t('payroll.baseAmount')}
                                    </th>
                                    <th className="border border-slate-300 px-2 py-2 text-end font-bold text-emerald-700">
                                        + {t('payroll.bonuses')}
                                    </th>
                                    <th className="border border-slate-300 px-2 py-2 text-end font-bold text-rose-700">
                                        − {t('payroll.deductions')}
                                    </th>
                                    <th className="border border-slate-300 px-2 py-2 text-end font-bold text-amber-700">
                                        − {t('payroll.advances')}
                                    </th>
                                    <th className="border border-slate-300 px-2 py-2 text-end font-bold text-purple-700">
                                        − {t('payroll.leaveAbsenceDeductions')}
                                    </th>
                                    <th className="border border-slate-300 px-2 py-2 text-end font-bold text-emerald-700">
                                        {t('payroll.paidAmount')}
                                    </th>
                                    <th className="border border-slate-300 px-2 py-2 text-end font-bold">
                                        {t('payroll.netPayable')}
                                    </th>
                                    <th className="w-32 border border-slate-300 px-2 py-2 text-center font-bold">
                                        {t('payroll.signature')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((r, idx) => (
                                    <tr
                                        key={r.id}
                                        className="hover:bg-slate-50"
                                    >
                                        <td className="border border-slate-300 px-2 py-2 text-center tabular-nums">
                                            {idx + 1}
                                        </td>
                                        <td className="border border-slate-300 px-2 py-2 font-medium">
                                            {r.employee_name}
                                        </td>
                                        <td className="border border-slate-300 px-2 py-2">
                                            {r.employee_father_name || '—'}
                                        </td>
                                        <td className="border border-slate-300 px-2 py-2 text-slate-600">
                                            {r.employee_role}
                                        </td>
                                        <td className="border border-slate-300 px-2 py-2 text-end tabular-nums">
                                            {formatPrice(r.base_amount)}
                                        </td>
                                        <td className="border border-slate-300 px-2 py-2 text-end text-emerald-700 tabular-nums">
                                            {r.bonuses > 0
                                                ? formatPrice(r.bonuses)
                                                : '—'}
                                        </td>
                                        <td className="border border-slate-300 px-2 py-2 text-end text-rose-700 tabular-nums">
                                            {r.deductions > 0
                                                ? formatPrice(r.deductions)
                                                : '—'}
                                        </td>
                                        <td className="border border-slate-300 px-2 py-2 text-end text-amber-700 tabular-nums">
                                            {r.advance_deductions > 0
                                                ? formatPrice(
                                                      r.advance_deductions,
                                                  )
                                                : '—'}
                                        </td>
                                        <td className="border border-slate-300 px-2 py-2 text-end text-purple-700 tabular-nums">
                                            {r.leave_deductions +
                                                r.absence_deductions >
                                            0
                                                ? formatPrice(
                                                      r.leave_deductions +
                                                          r.absence_deductions,
                                                  )
                                                : '—'}
                                        </td>
                                        <td className="border border-slate-300 px-2 py-2 text-end text-emerald-700 tabular-nums">
                                            {r.paid_amount > 0
                                                ? formatPrice(r.paid_amount)
                                                : '—'}
                                        </td>
                                        <td className="border border-slate-300 px-2 py-2 text-end font-bold tabular-nums">
                                            {formatPrice(
                                                Math.max(
                                                    0,
                                                    r.amount - r.paid_amount,
                                                ),
                                            )}
                                        </td>
                                        <td className="border border-slate-300 px-2 py-8 text-center">
                                            {/* intentionally blank — employee signs here */}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="bg-emerald-50 font-bold">
                                    <td
                                        className="border border-slate-300 px-2 py-2"
                                        colSpan={4}
                                    >
                                        {t('payroll.total')}
                                    </td>
                                    <td className="border border-slate-300 px-2 py-2 text-end tabular-nums">
                                        {formatPrice(totals.base_amount)}
                                    </td>
                                    <td className="border border-slate-300 px-2 py-2 text-end text-emerald-700 tabular-nums">
                                        {formatPrice(totals.bonuses)}
                                    </td>
                                    <td className="border border-slate-300 px-2 py-2 text-end text-rose-700 tabular-nums">
                                        {formatPrice(totals.deductions)}
                                    </td>
                                    <td className="border border-slate-300 px-2 py-2 text-end text-amber-700 tabular-nums">
                                        {formatPrice(totals.advance_deductions)}
                                    </td>
                                    <td className="border border-slate-300 px-2 py-2 text-end text-purple-700 tabular-nums">
                                        {formatPrice(
                                            totals.leave_deductions +
                                                totals.absence_deductions,
                                        )}
                                    </td>
                                    <td className="border border-slate-300 px-2 py-2 text-end text-emerald-700 tabular-nums">
                                        {formatPrice(totals.paid_amount)}
                                    </td>
                                    <td className="border border-slate-300 px-2 py-2 text-end tabular-nums">
                                        {formatPrice(
                                            Math.max(
                                                0,
                                                totals.amount -
                                                    totals.paid_amount,
                                            ),
                                        )}
                                    </td>
                                    <td className="border border-slate-300 px-2 py-2" />
                                </tr>
                            </tfoot>
                        </table>
                    )}
                </div>

                {/* Footer signatures */}
                <section className="roster-signatures grid grid-cols-3 gap-12 px-8 pt-8 pb-6">
                    <div className="text-center">
                        <div className="border-t-2 border-slate-400 pt-2">
                            <p className="text-sm font-semibold text-slate-700">
                                {t('payroll.preparedBy')}
                            </p>
                        </div>
                    </div>
                    <div className="text-center">
                        <div className="border-t-2 border-slate-400 pt-2">
                            <p className="text-sm font-semibold text-slate-700">
                                {t('payroll.approvedBy')}
                            </p>
                        </div>
                    </div>
                    <div className="text-center">
                        <div className="border-t-2 border-slate-400 pt-2">
                            <p className="text-sm font-semibold text-slate-700">
                                {t('payslip.signatureEmployer')}
                            </p>
                        </div>
                    </div>
                </section>
            </div>

            <style>{`
                /* On-screen A4 landscape preview */
                .roster-sheet {
                    width: 297mm;
                    min-height: 210mm;
                    max-width: 100%;
                    display: flex;
                    flex-direction: column;
                }

                @page {
                    size: A4 landscape;
                    margin: 10mm;
                }

                @media print {
                    html, body {
                        margin: 0 !important;
                        padding: 0 !important;
                        background: white !important;
                    }

                    body.roster-body .roster-screen {
                        padding: 0 !important;
                        background: white !important;
                        min-height: 0 !important;
                    }

                    body.roster-body .roster-sheet {
                        width: 100% !important;
                        min-height: 0 !important;
                        max-width: none !important;
                        margin: 0 !important;
                        border: 0 !important;
                        border-radius: 0 !important;
                        box-shadow: none !important;
                        background: white !important;
                        display: block !important;
                    }

                    /* Repeat the table column headers on every printed page
                       so each new page is self-readable. */
                    body.roster-body .roster-sheet thead {
                        display: table-header-group;
                    }

                    /* Some browsers (notably Firefox) repeat tfoot on every
                       page like thead. Override so the totals row only shows
                       once, at the bottom of the last page. */
                    body.roster-body .roster-sheet tfoot {
                        display: table-row-group;
                    }

                    /* Never split a row across pages — keeps signature column
                       and the row's amounts aligned. */
                    body.roster-body .roster-sheet tbody tr,
                    body.roster-body .roster-sheet tfoot tr {
                        page-break-inside: avoid;
                        break-inside: avoid;
                    }

                    /* Keep the prepared/approved/employer signature strip
                       together at the bottom — don't orphan one column on a
                       new page. */
                    body.roster-body .roster-signatures {
                        page-break-inside: avoid;
                        break-inside: avoid;
                    }

                    body.roster-body .roster-sheet,
                    body.roster-body .roster-sheet * {
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                        color-adjust: exact !important;
                    }
                }
            `}</style>
        </div>
    );
}
