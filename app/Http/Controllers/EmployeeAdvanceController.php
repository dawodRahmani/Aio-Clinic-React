<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeAdvance;
use App\Models\LedgerEntry;
use App\Services\EmployeeAdvanceService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class EmployeeAdvanceController extends Controller
{
    public function store(Request $request, Employee $employee): RedirectResponse
    {
        $data = $request->validate([
            'amount' => 'required|integer|min:1',
            'advance_date' => 'required|date',
            'reason' => 'nullable|string|max:120',
            'notes' => 'nullable|string|max:500',
        ]);

        EmployeeAdvanceService::record(
            employee: $employee,
            amount: (int) $data['amount'],
            advanceDate: $data['advance_date'],
            reason: $data['reason'] ?? null,
            createdBy: auth()->id(),
            notes: $data['notes'] ?? null,
        );

        return back();
    }

    public function destroy(EmployeeAdvance $advance): RedirectResponse
    {
        if ($advance->status !== 'outstanding') {
            return back()->withErrors([
                'advance' => 'این پیش‌پرداخت قبلاً کسر یا حذف شده و قابل لغو نیست.',
            ]);
        }

        // Once any of the advance has been recovered from a paid salary it can't
        // simply be cancelled — that money already moved. Reset the related
        // payroll payment first if you need to undo it.
        if ((int) $advance->repaid_amount > 0) {
            return back()->withErrors([
                'advance' => 'بخشی از این پیش‌پرداخت از معاش کسر شده و قابل لغو نیست. ابتدا پرداخت معاش مربوطه را برگردانید.',
            ]);
        }

        DB::transaction(function () use ($advance) {
            LedgerEntry::where('reference', 'ADV-'.$advance->id)->delete();
            $advance->update(['status' => 'cancelled']);

            // Re-derive any pending payroll row's deduction now that this
            // advance no longer counts toward the outstanding total.
            $employee = $advance->employee;
            if ($employee) {
                EmployeeAdvanceService::refreshPendingDeduction(
                    $employee,
                    EmployeeAdvanceService::shamsiMonthFor($advance->advance_date),
                );
            }
        });

        return back();
    }
}
