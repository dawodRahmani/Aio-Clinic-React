import { Head, usePage, Link } from '@inertiajs/react';
import { Printer, ArrowRight } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { formatShamsiMonthLabel, formatShamsiDate } from '@/lib/date';

interface PayslipSalary {
    id: number;
    employee_id: number;
    employee_name: string;
    employee_role: string;
    employee_phone: string;
    month: string;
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
    notes: string | null;
}

interface Clinic {
    name: string;
    address: string;
    phone: string;
}

interface Props extends Record<string, unknown> {
    salary: PayslipSalary;
    clinic: Clinic;
    logoUrl?: string | null;
}

const SYMBOL = '؋';

function formatPrice(amount: number): string {
    return `${amount.toLocaleString()} ${SYMBOL}`;
}

export default function PayslipPage() {
    const { t, i18n } = useTranslation();
    const { salary, clinic, logoUrl } = usePage<Props>().props;
    const showLogo = !!logoUrl;
    const showAddress = !!clinic?.address;
    const showPhone = !!clinic?.phone;

    useEffect(() => {
        document.body.classList.add('payslip-body');

        return () => document.body.classList.remove('payslip-body');
    }, []);

    const handlePrint = () => window.print();

    const gross = salary.base_amount + salary.bonuses;
    const totalDeductions =
        salary.deductions +
        salary.advance_deductions +
        salary.leave_deductions +
        salary.absence_deductions;
    const periodLabel =
        i18n.language === 'da'
            ? formatShamsiMonthLabel(salary.month)
            : salary.month;
    const paymentDateLabel = salary.payment_date
        ? i18n.language === 'da'
            ? formatShamsiDate(salary.payment_date)
            : salary.payment_date
        : '—';
    const payslipCode = `PS-${salary.id.toString().padStart(5, '0')}`;
    const generatedOn =
        i18n.language === 'da'
            ? formatShamsiDate(new Date().toISOString().slice(0, 10))
            : new Date().toISOString().slice(0, 10);

    return (
        <div className="payslip-screen min-h-screen bg-slate-100 px-4 py-8 dark:bg-background">
            <Head title={`${t('payslip.title')} — ${salary.employee_name}`} />

            {/* Controls — hidden in print */}
            <div
                className="payslip-controls mx-auto mb-4 flex items-center justify-between print:hidden"
                style={{ width: '210mm', maxWidth: '100%' }}
            >
                <Button variant="outline" size="sm" asChild>
                    <Link href="/payroll">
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

            {/* A4 Sheet */}
            <div className="payslip-sheet relative mx-auto overflow-hidden border border-slate-200 bg-white text-slate-900 shadow-xl print:border-0 print:shadow-none">
                {/* Decorative corner accents */}
                <div className="payslip-corner payslip-corner-tl" />
                <div className="payslip-corner payslip-corner-br" />

                {/* Header */}
                <header className="flex items-start justify-between gap-6 border-b-2 border-emerald-600 px-10 pt-10 pb-6">
                    <div className="flex min-w-0 items-start gap-4">
                        {showLogo && (
                            <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
                                <img
                                    src={logoUrl!}
                                    alt={clinic.name}
                                    className="size-full object-contain p-1.5"
                                />
                            </div>
                        )}
                        <div className="min-w-0">
                            <h1 className="truncate text-2xl leading-tight font-black text-slate-900">
                                {clinic.name}
                            </h1>
                            {showAddress && (
                                <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                                    {clinic.address}
                                </p>
                            )}
                            {showPhone && (
                                <p
                                    className="mt-0.5 text-xs text-slate-600"
                                    dir="ltr"
                                >
                                    {clinic.phone}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="shrink-0 text-end">
                        <div className="inline-block rounded-full bg-emerald-600 px-4 py-1.5 text-[11px] font-bold tracking-[0.15em] text-white uppercase">
                            {t('payslip.title')}
                        </div>
                        <div
                            className="mt-2 font-mono text-sm text-slate-500"
                            dir="ltr"
                        >
                            {payslipCode}
                        </div>
                    </div>
                </header>

                {/* Period band */}
                <div className="grid grid-cols-3 gap-6 border-b border-slate-200 bg-slate-50 px-10 py-5">
                    <div>
                        <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                            {t('payslip.period')}
                        </p>
                        <p className="mt-0.5 text-lg font-bold text-slate-900">
                            {periodLabel}
                        </p>
                    </div>
                    <div>
                        <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                            {t('payslip.paymentDate')}
                        </p>
                        <p className="mt-0.5 text-lg font-bold text-slate-900">
                            {paymentDateLabel}
                        </p>
                    </div>
                    <div>
                        <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                            {t('payslip.status')}
                        </p>
                        <p className="mt-0.5 text-lg font-bold">
                            <span
                                className={
                                    salary.status === 'paid'
                                        ? 'text-emerald-700'
                                        : salary.status === 'partial'
                                          ? 'text-amber-700'
                                          : 'text-slate-700'
                                }
                            >
                                {t(`payroll.status_${salary.status}`)}
                            </span>
                        </p>
                    </div>
                </div>

                {/* Employee info */}
                <section className="border-b border-slate-200 px-10 py-6">
                    <p className="mb-3 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                        {t('payslip.employee')}
                    </p>
                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <p className="text-2xl leading-tight font-black text-slate-900">
                                {salary.employee_name}
                            </p>
                            <p className="mt-0.5 text-sm text-slate-600">
                                {salary.employee_role}
                            </p>
                        </div>
                        <div className="space-y-1.5 self-center text-sm">
                            {salary.employee_phone && (
                                <div className="flex items-baseline justify-between gap-4">
                                    <span className="text-xs tracking-wider text-slate-500 uppercase">
                                        {t('payslip.phone')}
                                    </span>
                                    <span className="font-mono" dir="ltr">
                                        {salary.employee_phone}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {/* Earnings + Deductions breakdown */}
                <section className="grid grid-cols-2 gap-10 border-b border-slate-200 px-10 py-6">
                    {/* Earnings */}
                    <div>
                        <div className="mb-3 flex items-center gap-2">
                            <div className="size-2 rounded-full bg-emerald-500" />
                            <h3 className="text-xs font-black tracking-[0.15em] text-emerald-700 uppercase">
                                {t('payslip.earnings')}
                            </h3>
                        </div>
                        <table className="w-full text-sm">
                            <tbody>
                                <tr className="border-b border-slate-100">
                                    <td className="py-2 text-slate-600">
                                        {t('payroll.baseAmount')}
                                    </td>
                                    <td className="py-2 text-end font-semibold tabular-nums">
                                        {formatPrice(salary.base_amount)}
                                    </td>
                                </tr>
                                {salary.bonuses > 0 && (
                                    <tr className="border-b border-slate-100">
                                        <td className="py-2 text-slate-600">
                                            {t('payroll.bonuses')}
                                        </td>
                                        <td className="py-2 text-end font-semibold text-emerald-700 tabular-nums">
                                            +{formatPrice(salary.bonuses)}
                                        </td>
                                    </tr>
                                )}
                                <tr>
                                    <td className="pt-3 text-[11px] font-black tracking-wider text-slate-700 uppercase">
                                        {t('payslip.grossEarnings')}
                                    </td>
                                    <td className="pt-3 text-end font-black text-slate-900 tabular-nums">
                                        {formatPrice(gross)}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    {/* Deductions */}
                    <div>
                        <div className="mb-3 flex items-center gap-2">
                            <div className="size-2 rounded-full bg-rose-500" />
                            <h3 className="text-xs font-black tracking-[0.15em] text-rose-700 uppercase">
                                {t('payslip.deductions')}
                            </h3>
                        </div>
                        <table className="w-full text-sm">
                            <tbody>
                                {salary.deductions > 0 && (
                                    <tr className="border-b border-slate-100">
                                        <td className="py-2 text-slate-600">
                                            {t('payroll.deductions')}
                                        </td>
                                        <td className="py-2 text-end font-semibold text-rose-700 tabular-nums">
                                            −{formatPrice(salary.deductions)}
                                        </td>
                                    </tr>
                                )}
                                {salary.advance_deductions > 0 && (
                                    <tr className="border-b border-slate-100">
                                        <td className="py-2 text-slate-600">
                                            {t('payslip.advanceRepayment')}
                                        </td>
                                        <td className="py-2 text-end font-semibold text-amber-700 tabular-nums">
                                            −
                                            {formatPrice(
                                                salary.advance_deductions,
                                            )}
                                        </td>
                                    </tr>
                                )}
                                {salary.leave_deductions > 0 && (
                                    <tr className="border-b border-slate-100">
                                        <td className="py-2 text-slate-600">
                                            {t('payslip.leaveDeduction')}
                                        </td>
                                        <td className="py-2 text-end font-semibold text-blue-700 tabular-nums">
                                            −
                                            {formatPrice(
                                                salary.leave_deductions,
                                            )}
                                        </td>
                                    </tr>
                                )}
                                {salary.absence_deductions > 0 && (
                                    <tr className="border-b border-slate-100">
                                        <td className="py-2 text-slate-600">
                                            {t('payslip.absenceDeduction')}
                                        </td>
                                        <td className="py-2 text-end font-semibold text-purple-700 tabular-nums">
                                            −
                                            {formatPrice(
                                                salary.absence_deductions,
                                            )}
                                        </td>
                                    </tr>
                                )}
                                {totalDeductions === 0 && (
                                    <tr>
                                        <td
                                            className="py-3 text-sm text-slate-400 italic"
                                            colSpan={2}
                                        >
                                            {t('payslip.noDeductions')}
                                        </td>
                                    </tr>
                                )}
                                <tr>
                                    <td className="pt-3 text-[11px] font-black tracking-wider text-slate-700 uppercase">
                                        {t('payslip.totalDeductions')}
                                    </td>
                                    <td className="pt-3 text-end font-black text-slate-900 tabular-nums">
                                        −{formatPrice(totalDeductions)}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Net payable — hero band */}
                <section className="bg-gradient-to-l from-emerald-600 to-emerald-700 px-10 py-6 text-white">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-[10px] font-semibold tracking-[0.2em] uppercase opacity-80">
                                {t('payslip.netPayable')}
                            </p>
                            <p className="mt-1 text-4xl font-black tabular-nums">
                                {formatPrice(salary.amount)}
                            </p>
                        </div>
                        <div className="text-end">
                            <p className="text-[10px] font-semibold tracking-[0.2em] uppercase opacity-80">
                                {t('payslip.paidAmount')}
                            </p>
                            <p className="mt-1 text-2xl font-bold tabular-nums">
                                {formatPrice(salary.paid_amount)}
                            </p>
                        </div>
                    </div>
                </section>

                {/* Notes */}
                {salary.notes && (
                    <section className="border-b border-slate-200 px-10 py-4 text-sm">
                        <p className="mb-1 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                            {t('payroll.notes')}
                        </p>
                        <p className="whitespace-pre-wrap text-slate-700">
                            {salary.notes}
                        </p>
                    </section>
                )}

                {/* Spacer — pushes signatures to bottom on A4 */}
                <div className="payslip-spacer" />

                {/* Signatures */}
                <section className="grid grid-cols-2 gap-16 px-10 pt-12 pb-8">
                    <div className="text-center">
                        <div className="border-t-2 border-slate-400 pt-2">
                            <p className="text-sm font-semibold text-slate-700">
                                {t('payslip.signatureEmployee')}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                                {salary.employee_name}
                            </p>
                        </div>
                    </div>
                    <div className="text-center">
                        <div className="border-t-2 border-slate-400 pt-2">
                            <p className="text-sm font-semibold text-slate-700">
                                {t('payslip.signatureEmployer')}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                                {clinic.name}
                            </p>
                        </div>
                    </div>
                </section>

                {/* Footer bar */}
                <footer className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-10 py-3 text-[10px] text-slate-500">
                    <span className="font-mono" dir="ltr">
                        {payslipCode}
                    </span>
                    <span>{clinic.name}</span>
                    <span dir="ltr">{generatedOn}</span>
                </footer>
            </div>

            <style>{`
                /* On-screen A4 preview */
                .payslip-sheet {
                    width: 210mm;
                    min-height: 297mm;
                    max-width: 100%;
                    display: flex;
                    flex-direction: column;
                }

                /* Flex spacer pushes signatures + footer to the bottom of the sheet */
                .payslip-sheet .payslip-spacer {
                    flex: 1 1 auto;
                }

                /* Corner accents */
                .payslip-corner {
                    position: absolute;
                    width: 80px;
                    height: 80px;
                    border: 3px solid #059669;
                    pointer-events: none;
                }
                .payslip-corner-tl {
                    top: 12px;
                    inset-inline-start: 12px;
                    border-inline-end: none;
                    border-bottom: none;
                }
                .payslip-corner-br {
                    bottom: 12px;
                    inset-inline-end: 12px;
                    border-inline-start: none;
                    border-top: none;
                }

                @page {
                    size: A4;
                    margin: 0;
                }

                @media print {
                    html, body {
                        margin: 0 !important;
                        padding: 0 !important;
                        background: white !important;
                        width: 210mm;
                    }

                    body.payslip-body * { visibility: hidden !important; }
                    body.payslip-body .payslip-sheet,
                    body.payslip-body .payslip-sheet * { visibility: visible !important; }

                    body.payslip-body .payslip-sheet {
                        position: absolute;
                        inset: 0;
                        margin: 0 !important;
                        width: 210mm !important;
                        min-height: 297mm !important;
                        max-width: none !important;
                        border: 0 !important;
                        border-radius: 0 !important;
                        box-shadow: none !important;
                        background: white !important;
                        page-break-inside: avoid;
                    }

                    body.payslip-body .payslip-sheet,
                    body.payslip-body .payslip-sheet * {
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                        color-adjust: exact !important;
                    }
                }
            `}</style>
        </div>
    );
}
