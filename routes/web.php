<?php

use App\Http\Controllers\AccountingController;
use App\Http\Controllers\AppointmentController;
use App\Http\Controllers\AppointmentReminderController;
use App\Http\Controllers\AttendanceController;
use App\Http\Controllers\ClinicalTermController;
use App\Http\Controllers\ConsentFormController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DentalChartController;
use App\Http\Controllers\DoctorController;
use App\Http\Controllers\DrugController;
use App\Http\Controllers\DrugFormController;
use App\Http\Controllers\EmployeeAdvanceController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\EmployeeLeaveController;
use App\Http\Controllers\ExpenseController;
use App\Http\Controllers\FinancialReportController;
use App\Http\Controllers\FollowUpController;
use App\Http\Controllers\HolidayController;
use App\Http\Controllers\LaboratoryController;
use App\Http\Controllers\LabOrderController;
use App\Http\Controllers\LabOrderPaymentController;
use App\Http\Controllers\LabServiceController;
use App\Http\Controllers\MedicalHistoryController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\OrthoCaseReportPrintController;
use App\Http\Controllers\OrthoController;
use App\Http\Controllers\PatientController;
use App\Http\Controllers\PatientFileController;
use App\Http\Controllers\PatientReportController;
use App\Http\Controllers\PayrollController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\PerioChartController;
use App\Http\Controllers\PermissionController;
use App\Http\Controllers\PrescriptionController;
use App\Http\Controllers\PrescriptionTemplateController;
use App\Http\Controllers\RoleController;
use App\Http\Controllers\SalaryController;
use App\Http\Controllers\ServiceController;
use App\Http\Controllers\ShiftController;
use App\Http\Controllers\SupplyInventoryController;
use App\Http\Controllers\TreatmentPlanController;
use App\Http\Controllers\TreatmentPlanPrintController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\VisitController;
use App\Http\Controllers\VisitNoteController;
use App\Http\Controllers\WaitingRoomController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/login')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {

    // Dashboard — accessible to all authenticated users
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');

    // ── Users ──────────────────────────────────────────────────
    Route::middleware('permission:users.view')->group(function () {
        Route::get('users', [UserController::class, 'index'])->name('users.index');
        Route::post('users', [UserController::class, 'store'])->middleware('permission:users.create')->name('users.store');
        Route::put('users/{user}', [UserController::class, 'update'])->middleware('permission:users.edit')->name('users.update');
        Route::delete('users/{user}', [UserController::class, 'destroy'])->middleware('permission:users.delete')->name('users.destroy');
        Route::patch('users/{user}/toggle-active', [UserController::class, 'toggleActive'])->middleware('permission:users.edit')->name('users.toggle-active');
    });

    // ── Doctors (DCMIS: Users with the "doctor" role, gated on singular
    //    "user.*" permissions like the DCMIS Doctors screen) ─────────
    Route::middleware('permission:user.view')->group(function () {
        Route::get('doctors', [DoctorController::class, 'index'])->name('doctors.index');
        Route::post('doctors', [DoctorController::class, 'store'])->middleware('permission:user.create')->name('doctors.store');
        Route::patch('doctors/{doctor}', [DoctorController::class, 'update'])->middleware('permission:user.edit')->name('doctors.update');
        Route::delete('doctors/{doctor}', [DoctorController::class, 'destroy'])->middleware('permission:user.delete')->name('doctors.destroy');
    });

    // ── Roles & Permissions ────────────────────────────────────
    Route::middleware('permission:settings.manage')->group(function () {
        Route::get('roles', [RoleController::class, 'index'])->name('roles.index');
        Route::post('roles', [RoleController::class, 'store'])->name('roles.store');
        Route::put('roles/{role}', [RoleController::class, 'update'])->name('roles.update');
        Route::delete('roles/{role}', [RoleController::class, 'destroy'])->name('roles.destroy');
        Route::patch('roles/{role}/permissions', [RoleController::class, 'syncPermissions'])->name('roles.permissions');
        Route::get('permissions', [PermissionController::class, 'index'])->name('permissions.index');
    });

    // ── Patients ───────────────────────────────────────────────
    Route::middleware('permission:patient.view')->group(function () {
        Route::get('patients', [PatientController::class, 'index'])->name('patients.index');
        Route::post('patients', [PatientController::class, 'store'])->middleware('permission:patient.create')->name('patients.store');
        Route::get('patients/{patient}', [PatientController::class, 'show'])->name('patients.show');
        // Printable patient records dossier (chosen sections, opens in a new tab)
        Route::get('patients/{patient}/report', [PatientReportController::class, 'print'])->name('patients.report');
        Route::patch('patients/{patient}', [PatientController::class, 'update'])->middleware('permission:patient.edit')->name('patients.update');
        Route::delete('patients/{patient}', [PatientController::class, 'destroy'])->middleware('permission:patient.delete')->name('patients.destroy');

        // Medical History tab
        Route::post('patients/{patient}/medical-histories', [MedicalHistoryController::class, 'store'])->middleware('permission:patient.medical_history.create')->name('patients.medical-histories.store');
        Route::patch('patients/{patient}/medical-histories/{medicalHistory}', [MedicalHistoryController::class, 'update'])->middleware('permission:patient.medical_history.edit')->scopeBindings()->name('patients.medical-histories.update');
        Route::delete('patients/{patient}/medical-histories/{medicalHistory}', [MedicalHistoryController::class, 'destroy'])->middleware('permission:patient.medical_history.delete')->scopeBindings()->name('patients.medical-histories.destroy');

        // Files (X-rays / lab results) tab
        Route::post('patients/{patient}/files', [PatientFileController::class, 'store'])->middleware('permission:patient.files.create')->name('patients.files.store');
        Route::delete('patients/{patient}/files/{patientFile}', [PatientFileController::class, 'destroy'])->middleware('permission:patient.files.delete')->scopeBindings()->name('patients.files.destroy');
    });

    // ── Appointments (DCMIS singular "appointment.*" permissions) ──
    Route::middleware('permission:appointment.view')->group(function () {
        Route::get('appointments', [AppointmentController::class, 'index'])->name('appointments.index');
        Route::get('appointments/calendar', [AppointmentController::class, 'calendar'])->name('appointments.calendar');
        Route::get('appointments/search-patients', [AppointmentController::class, 'searchPatients'])->name('appointments.search-patients');
        Route::get('appointments/{patient}/context', [AppointmentController::class, 'patientContext'])->name('appointments.context');
        // Shared create action — booking page, calendar and patient-profile tab all POST here.
        Route::post('appointments', [AppointmentController::class, 'store'])->middleware('permission:appointment.create')->name('appointments.store');
        Route::patch('appointments/{appointment}', [AppointmentController::class, 'update'])->middleware('permission:appointment.edit')->name('appointments.update');
        Route::patch('appointments/{appointment}/status', [AppointmentController::class, 'updateStatus'])->middleware('permission:appointment.edit')->name('appointments.status');
        Route::post('appointments/{appointment}/send-email', [AppointmentController::class, 'sendEmail'])->name('appointments.send-email');
        Route::delete('appointments/{appointment}', [AppointmentController::class, 'destroy'])->middleware('permission:appointment.delete')->name('appointments.destroy');
    });

    // ── Waiting Room ───────────────────────────────────────────
    Route::middleware('permission:appointment.view')->group(function () {
        Route::get('waiting-room', [WaitingRoomController::class, 'index'])->name('waiting-room.index');
        Route::post('waiting-room/walk-in', [WaitingRoomController::class, 'storeWalkIn'])->middleware('permission:appointment.edit')->name('waiting-room.walk-in');
        Route::patch('waiting-room/{appointment}/status', [WaitingRoomController::class, 'updateStatus'])->middleware('permission:appointment.edit')->name('waiting-room.status');
    });

    // ── Appointment Reminders ──────────────────────────────────
    Route::get('appointment-reminders', [AppointmentReminderController::class, 'index'])
        ->middleware('permission:appointment.reminders.view')
        ->name('appointment-reminders.index');

    // ── Notifications ──────────────────────────────────────────
    Route::middleware('permission:notification.view')->group(function () {
        Route::get('notifications', [NotificationController::class, 'index'])->name('notifications.index');
        Route::patch('notifications/{id}/read', [NotificationController::class, 'markAsRead'])->middleware('permission:notification.read')->name('notifications.read');
        Route::patch('notifications/mark-all-read', [NotificationController::class, 'markAllAsRead'])->middleware('permission:notification.mark_all_read')->name('notifications.read-all');
        Route::delete('notifications/{id}', [NotificationController::class, 'destroy'])->middleware('permission:notification.delete')->name('notifications.destroy');
    });

    // ── Treatment Plans (DCMIS singular "treatment_plan.*" permissions) ──
    Route::middleware('permission:treatment_plan.view')->group(function () {
        Route::get('patients/{patient}/treatment-plans/create', [TreatmentPlanController::class, 'create'])->middleware('permission:treatment_plan.create')->name('treatment-plans.create');
        Route::post('patients/{patient}/treatment-plans', [TreatmentPlanController::class, 'store'])->middleware('permission:treatment_plan.create')->name('treatment-plans.store');
        Route::get('treatment-plans/{plan}/edit', [TreatmentPlanController::class, 'edit'])->middleware('permission:treatment_plan.edit')->name('treatment-plans.edit');
        Route::patch('treatment-plans/{plan}', [TreatmentPlanController::class, 'update'])->middleware('permission:treatment_plan.edit')->name('treatment-plans.update');
        Route::delete('treatment-plans/{plan}', [TreatmentPlanController::class, 'destroy'])->middleware('permission:treatment_plan.delete')->name('treatment-plans.destroy');
        // Read-only dental chart viewer (DCMIS TreatmentShowFixed)
        Route::get('patients/{patient}/treatment-show/{plan?}', [TreatmentPlanController::class, 'show'])->name('treatment.show');
        // Progress notes — a doctor logs a note each visit (multi-day treatment)
        Route::post('treatment-plans/{plan}/notes', [TreatmentPlanController::class, 'storeNote'])->middleware('permission:treatment_plan.edit')->name('treatment-plans.notes.store');
        // Printable A4 treatment plan (opens in a new tab, auto-print)
        Route::get('treatment-plans/{plan}/print', [TreatmentPlanPrintController::class, 'print'])->name('treatment-plans.print');
    });

    // ── Dental Chart (patient profile tab) ─────────────────────
    Route::middleware('permission:dental_chart.view')->group(function () {
        Route::post('patients/{patient}/dental-chart/tooth', [DentalChartController::class, 'saveTooth'])->middleware('permission:dental_chart.edit')->name('dental-chart.tooth');
        Route::post('patients/{patient}/dental-chart/notes', [DentalChartController::class, 'saveNotes'])->middleware('permission:dental_chart.edit')->name('dental-chart.notes');
    });

    // ── Visit Notes / SOAP (patient profile tab) ───────────────
    Route::middleware('permission:visit_notes.view')->group(function () {
        Route::post('patients/{patient}/visit-notes', [VisitNoteController::class, 'store'])->middleware('permission:visit_notes.create')->name('visit-notes.store');
        Route::patch('visit-notes/{visitNote}', [VisitNoteController::class, 'update'])->middleware('permission:visit_notes.edit')->name('visit-notes.update');
        Route::delete('visit-notes/{visitNote}', [VisitNoteController::class, 'destroy'])->middleware('permission:visit_notes.delete')->name('visit-notes.destroy');
    });

    // ── Orthodontics (patient profile tab) ─────────────────────
    Route::middleware('permission:ortho.view')->group(function () {
        Route::post('patients/{patient}/ortho-records', [OrthoController::class, 'storeRecord'])->middleware('permission:ortho.create')->name('ortho-records.store');
        Route::patch('ortho-records/{orthoRecord}', [OrthoController::class, 'updateRecord'])->middleware('permission:ortho.edit')->name('ortho-records.update');
        Route::delete('ortho-records/{orthoRecord}', [OrthoController::class, 'destroyRecord'])->middleware('permission:ortho.delete')->name('ortho-records.destroy');
        Route::post('ortho-records/{orthoRecord}/visits', [OrthoController::class, 'storeVisit'])->middleware('permission:ortho.create')->name('ortho-visits.store');
        Route::patch('ortho-visits/{orthoVisit}', [OrthoController::class, 'updateVisit'])->middleware('permission:ortho.edit')->name('ortho-visits.update');
        Route::delete('ortho-visits/{orthoVisit}', [OrthoController::class, 'destroyVisit'])->middleware('permission:ortho.delete')->name('ortho-visits.destroy');
        // Printable A4 orthodontic case report (opens in a new tab, auto-print)
        Route::get('ortho-records/{orthoRecord}/print', [OrthoCaseReportPrintController::class, 'print'])->name('ortho-records.print');
    });

    // ── Periodontal Charts (patient profile tab) ───────────────
    Route::middleware('permission:perio_chart.view')->group(function () {
        Route::post('patients/{patient}/perio-charts', [PerioChartController::class, 'storeChart'])->middleware('permission:perio_chart.create')->name('perio-charts.store');
        Route::get('patients/{patient}/perio-charts/{perioChart}', [PerioChartController::class, 'show'])->scopeBindings()->name('perio-charts.show');
        Route::post('perio-charts/{perioChart}/tooth', [PerioChartController::class, 'saveTooth'])->middleware('permission:perio_chart.edit')->name('perio-charts.tooth');
        Route::delete('perio-charts/{perioChart}', [PerioChartController::class, 'destroyChart'])->middleware('permission:perio_chart.delete')->name('perio-charts.destroy');
    });

    // ── Prescriptions (DCMIS singular "prescription.*" permissions) ──
    Route::middleware('permission:prescription.view')->group(function () {
        Route::get('prescription/new', [PrescriptionController::class, 'create'])->middleware('permission:prescription.create')->name('prescription.new');
        Route::get('prescription/search-patients', [PrescriptionController::class, 'searchPatients'])->name('prescription.search-patients');
        Route::post('prescriptions', [PrescriptionController::class, 'store'])->middleware('permission:prescription.create')->name('prescription.store');
        // Printable page (opens in a new tab, auto-print; A5 → two halves on A4 landscape)
        Route::get('prescriptions/{prescription}/print', [PrescriptionController::class, 'print'])->name('prescription.print');
        Route::delete('prescriptions/{prescription}', [PrescriptionController::class, 'destroy'])->middleware('permission:prescription.delete')->name('prescription.destroy');
    });

    // ── Drug catalog ───────────────────────────────────────────
    Route::middleware('permission:drugs.view')->group(function () {
        Route::get('prescription/drugs', [DrugController::class, 'index'])->name('drugs.index');
        Route::post('prescription/drugs', [DrugController::class, 'store'])->middleware('permission:drugs.create')->name('drugs.store');
        Route::post('prescription/drugs/import', [DrugController::class, 'import'])->middleware('permission:drugs.import')->name('drugs.import');
        Route::patch('prescription/drugs/{drug}', [DrugController::class, 'update'])->middleware('permission:drugs.edit')->name('drugs.update');
        Route::delete('prescription/drugs/{drug}', [DrugController::class, 'destroy'])->middleware('permission:drugs.delete')->name('drugs.destroy');
    });

    // ── Drug forms (sortable catalog) ──────────────────────────
    Route::middleware('permission:drug_forms.view')->group(function () {
        Route::get('prescription/drug-forms', [DrugFormController::class, 'index'])->name('drug-forms.index');
        Route::post('prescription/drug-forms', [DrugFormController::class, 'store'])->middleware('permission:drug_forms.manage')->name('drug-forms.store');
        Route::patch('prescription/drug-forms/{drugForm}', [DrugFormController::class, 'update'])->middleware('permission:drug_forms.manage')->name('drug-forms.update');
        Route::delete('prescription/drug-forms/{drugForm}', [DrugFormController::class, 'destroy'])->middleware('permission:drug_forms.manage')->name('drug-forms.destroy');
        Route::post('prescription/drug-forms/{drugForm}/move', [DrugFormController::class, 'move'])->middleware('permission:drug_forms.manage')->name('drug-forms.move');
    });

    // ── Clinical terms (symptoms / lab findings / diagnoses) ───
    Route::middleware('permission:clinical_terms.view')->group(function () {
        Route::get('prescription/clinical-data', [ClinicalTermController::class, 'index'])->name('clinical-data.index');
        Route::post('prescription/clinical-data', [ClinicalTermController::class, 'store'])->middleware('permission:clinical_terms.manage')->name('clinical-data.store');
        Route::patch('prescription/clinical-data/{clinicalTerm}', [ClinicalTermController::class, 'update'])->middleware('permission:clinical_terms.manage')->name('clinical-data.update');
        Route::delete('prescription/clinical-data/{clinicalTerm}', [ClinicalTermController::class, 'destroy'])->middleware('permission:clinical_terms.manage')->name('clinical-data.destroy');
    });

    // ── Prescription templates (paper designer) ────────────────
    Route::middleware('permission:prescription_templates.view')->group(function () {
        Route::get('prescription/templates', [PrescriptionTemplateController::class, 'index'])->name('prescription-templates.index');
        Route::post('prescription/templates', [PrescriptionTemplateController::class, 'store'])->middleware('permission:prescription_templates.manage')->name('prescription-templates.store');
        // POST (not PATCH) so multipart image uploads work without method spoofing.
        Route::post('prescription/templates/{template}', [PrescriptionTemplateController::class, 'update'])->middleware('permission:prescription_templates.manage')->name('prescription-templates.update');
        Route::delete('prescription/templates/{template}', [PrescriptionTemplateController::class, 'destroy'])->middleware('permission:prescription_templates.manage')->name('prescription-templates.destroy');
        Route::post('prescription/templates/{template}/duplicate', [PrescriptionTemplateController::class, 'duplicate'])->middleware('permission:prescription_templates.manage')->name('prescription-templates.duplicate');
        Route::post('prescription/templates/{template}/set-default', [PrescriptionTemplateController::class, 'setDefault'])->middleware('permission:prescription_templates.manage')->name('prescription-templates.set-default');
    });

    // ── Laboratories (DCMIS "lab.*" permissions) ───────────────
    Route::middleware('permission:lab.view')->group(function () {
        Route::get('laboratories', [LaboratoryController::class, 'index'])->name('laboratories.index');
        Route::post('laboratories', [LaboratoryController::class, 'store'])->middleware('permission:lab.create')->name('laboratories.store');
        Route::patch('laboratories/{laboratory}', [LaboratoryController::class, 'update'])->middleware('permission:lab.edit')->name('laboratories.update');
        Route::delete('laboratories/{laboratory}', [LaboratoryController::class, 'destroy'])->middleware('permission:lab.delete')->name('laboratories.destroy');
    });

    // ── Lab services (per laboratory) ──────────────────────────
    Route::middleware('permission:lab.services.view')->group(function () {
        Route::get('laboratories/{laboratory}/services', [LabServiceController::class, 'index'])->name('laboratories.services');
        Route::post('laboratories/{laboratory}/services', [LabServiceController::class, 'store'])->middleware('permission:lab.services.create')->name('laboratories.services.store');
        Route::patch('laboratories/{laboratory}/services/{service}', [LabServiceController::class, 'update'])->middleware('permission:lab.services.edit')->scopeBindings()->name('laboratories.services.update');
        Route::delete('laboratories/{laboratory}/services/{service}', [LabServiceController::class, 'destroy'])->middleware('permission:lab.services.delete')->scopeBindings()->name('laboratories.services.destroy');
    });

    // ── Lab orders (per laboratory, DCMIS-style paths) ─────────
    Route::middleware('permission:lab.orders.view')->group(function () {
        Route::get('laboratories/{laboratory}/orders', [LabOrderController::class, 'index'])->name('laboratories.orders');
        Route::post('laboratories/{laboratory}/orders', [LabOrderController::class, 'store'])->middleware('permission:lab.orders.create')->name('laboratories.orders.store');
        Route::get('laboratories/{laboratory}/orders/{order}', [LabOrderController::class, 'show'])->scopeBindings()->name('lab-orders.show');
        Route::get('laboratories/{laboratory}/orders/{order}/edit', [LabOrderController::class, 'edit'])->middleware('permission:lab.orders.edit')->scopeBindings()->name('lab-orders.edit');
        Route::patch('laboratories/{laboratory}/orders/{order}', [LabOrderController::class, 'update'])->middleware('permission:lab.orders.edit')->scopeBindings()->name('lab-orders.update');
        Route::post('lab-orders/{order}/deliver', [LabOrderController::class, 'markDelivered'])->middleware('permission:lab.orders.edit')->name('lab-orders.deliver');
        Route::delete('lab-orders/{order}', [LabOrderController::class, 'destroy'])->middleware('permission:lab.orders.delete')->name('lab-orders.destroy');
    });

    // ── Lab order payments ─────────────────────────────────────
    Route::middleware('permission:lab.orders.payments.view')->group(function () {
        Route::post('lab-orders/{order}/payments', [LabOrderPaymentController::class, 'store'])->middleware('permission:lab.orders.payments.create')->name('lab-order-payments.store');
        // Printable pages (open in a new tab, auto-print)
        Route::get('lab-payments/{payment}/invoice', [LabOrderPaymentController::class, 'invoice'])->name('lab-payments.invoice');
        Route::get('lab-orders/{order}/payments-report', [LabOrderPaymentController::class, 'report'])->name('lab-orders.payments-report');
    });

    // ── Payments (DCMIS singular "payment.*" permissions) ──────
    Route::middleware('permission:payment.view')->group(function () {
        Route::post('payments/{payment}/pay', [PaymentController::class, 'pay'])->middleware('permission:payment.create')->name('payments.pay');
        Route::post('payments/{payment}/discount', [PaymentController::class, 'discount'])->middleware('permission:payment.edit')->name('payments.discount');
        // Printable pages (open in a new tab, auto-print)
        Route::get('payments/{payment}/invoice', [PaymentController::class, 'invoice'])->name('payments.invoice');
        Route::get('payments/{payment}/thermal', [PaymentController::class, 'thermal'])->name('payments.thermal');
    });

    // ── Visits ─────────────────────────────────────────────────
    Route::middleware('permission:visits.view')->group(function () {
        Route::get('visits', [VisitController::class, 'index'])->name('visits.index');
        Route::post('visits', [VisitController::class, 'store'])->middleware('permission:visits.create')->name('visits.store');
        Route::patch('visits/{visit}', [VisitController::class, 'update'])->middleware('permission:visits.edit')->name('visits.update');
        Route::patch('visits/{visit}/pay', [VisitController::class, 'pay'])->middleware('permission:visits.edit')->name('visits.pay');
        Route::delete('visits/{visit}', [VisitController::class, 'destroy'])->middleware('permission:visits.delete')->name('visits.destroy');
    });

    // ── Expenses (DCMIS singular "expense.*" permissions) ──────
    Route::middleware('permission:expense.view')->group(function () {
        Route::get('expenses', [ExpenseController::class, 'index'])->name('expenses.index');
        // Printable date-range report (opens in a new tab, auto-print).
        Route::get('expenses/report', [ExpenseController::class, 'report'])->middleware('permission:expense.reports.view')->name('expenses.report');

        // Dynamic category management (must be declared before expenses/{expense}).
        Route::post('expenses/categories', [ExpenseController::class, 'storeCategory'])->middleware('permission:expense.create')->name('expenses.categories.store');
        Route::patch('expenses/categories/{category}', [ExpenseController::class, 'updateCategory'])->middleware('permission:expense.edit')->name('expenses.categories.update');
        Route::delete('expenses/categories/{category}', [ExpenseController::class, 'destroyCategory'])->middleware('permission:expense.delete')->name('expenses.categories.destroy');

        Route::post('expenses', [ExpenseController::class, 'store'])->middleware('permission:expense.create')->name('expenses.store');
        // POST (not PATCH) so multipart receipt uploads work without method spoofing.
        Route::post('expenses/{expense}', [ExpenseController::class, 'update'])->middleware('permission:expense.edit')->name('expenses.update');
        Route::delete('expenses/{expense}', [ExpenseController::class, 'destroy'])->middleware('permission:expense.delete')->name('expenses.destroy');

        // Approval workflow.
        Route::post('expenses/{expense}/approve', [ExpenseController::class, 'approve'])->middleware('permission:expense.edit')->name('expenses.approve');
        Route::post('expenses/{expense}/reject', [ExpenseController::class, 'reject'])->middleware('permission:expense.edit')->name('expenses.reject');
    });

    // ── Consent Forms ──────────────────────────────────────────
    Route::middleware('permission:consent_forms.view')->group(function () {
        Route::get('consent-forms', [ConsentFormController::class, 'index'])->name('consent-forms.index');
        Route::post('consent-forms/templates', [ConsentFormController::class, 'storeTemplate'])->middleware('permission:consent_forms.create')->name('consent-forms.templates.store');
        Route::patch('consent-forms/templates/{template}', [ConsentFormController::class, 'updateTemplate'])->middleware('permission:consent_forms.edit')->name('consent-forms.templates.update');
        Route::delete('consent-forms/templates/{template}', [ConsentFormController::class, 'destroyTemplate'])->middleware('permission:consent_forms.delete')->name('consent-forms.templates.destroy');
        Route::post('consent-forms/consents', [ConsentFormController::class, 'storeConsent'])->middleware('permission:consent_forms.create')->name('consent-forms.consents.store');
        Route::patch('consent-forms/consents/{consent}', [ConsentFormController::class, 'updateConsent'])->middleware('permission:consent_forms.edit')->name('consent-forms.consents.update');
        Route::delete('consent-forms/consents/{consent}', [ConsentFormController::class, 'destroyConsent'])->middleware('permission:consent_forms.delete')->name('consent-forms.consents.destroy');
    });

    // ── Supply Inventory ───────────────────────────────────────
    Route::middleware('permission:supply_inventory.view')->group(function () {
        Route::get('supply-inventory', [SupplyInventoryController::class, 'index'])->name('supply-inventory.index');
        Route::post('supply-inventory/items', [SupplyInventoryController::class, 'storeItem'])->middleware('permission:supply_inventory.create')->name('supply-inventory.items.store');
        Route::patch('supply-inventory/items/{item}', [SupplyInventoryController::class, 'updateItem'])->middleware('permission:supply_inventory.edit')->name('supply-inventory.items.update');
        Route::delete('supply-inventory/items/{item}', [SupplyInventoryController::class, 'destroyItem'])->middleware('permission:supply_inventory.delete')->name('supply-inventory.items.destroy');
        Route::post('supply-inventory/items/{item}/stock-in', [SupplyInventoryController::class, 'stockIn'])->middleware('permission:supply_inventory.edit')->name('supply-inventory.stock-in');
        Route::post('supply-inventory/items/{item}/stock-out', [SupplyInventoryController::class, 'stockOut'])->middleware('permission:supply_inventory.edit')->name('supply-inventory.stock-out');
    });

    // ── Services catalog (DCMIS singular "service.*" permissions) ──
    Route::middleware('permission:service.view')->group(function () {
        Route::get('services', [ServiceController::class, 'index'])->name('services.index');
        Route::post('services', [ServiceController::class, 'store'])->middleware('permission:service.create')->name('services.store');
        Route::patch('services/{service}', [ServiceController::class, 'update'])->middleware('permission:service.edit')->name('services.update');
        Route::delete('services/{service}', [ServiceController::class, 'destroy'])->middleware('permission:service.delete')->name('services.destroy');
    });

    // ── Follow-ups (patient profile tab) ───────────────────────
    Route::middleware('permission:patient.follow_ups.view')->group(function () {
        Route::post('patients/{patient}/follow-ups', [FollowUpController::class, 'store'])->middleware('permission:patient.follow_ups.create')->name('follow-ups.store');
        Route::patch('follow-ups/{followUp}', [FollowUpController::class, 'update'])->middleware('permission:patient.follow_ups.edit')->name('follow-ups.update');
        Route::patch('follow-ups/{followUp}/status', [FollowUpController::class, 'updateStatus'])->middleware('permission:patient.follow_ups.edit')->name('follow-ups.status');
        Route::delete('follow-ups/{followUp}', [FollowUpController::class, 'destroy'])->middleware('permission:patient.follow_ups.delete')->name('follow-ups.destroy');
    });

    // ── Employees ──────────────────────────────────────────────
    Route::middleware('permission:employees.view')->group(function () {
        Route::get('employees', [EmployeeController::class, 'index'])->name('employees.index');
        Route::post('employees', [EmployeeController::class, 'store'])->middleware('permission:employees.create')->name('employees.store');
        Route::patch('employees/{employee}', [EmployeeController::class, 'update'])->middleware('permission:employees.edit')->name('employees.update');
        Route::delete('employees/{employee}', [EmployeeController::class, 'destroy'])->middleware('permission:employees.delete')->name('employees.destroy');
        Route::get('employees/{employee}/salary', [EmployeeController::class, 'salary'])->name('employees.salary');

        // Employee advances (cash given ahead of payroll, deducted next cycle)
        Route::post('employees/{employee}/advances', [EmployeeAdvanceController::class, 'store'])->middleware('permission:employees.edit')->name('employees.advances.store');
        Route::delete('employee-advances/{advance}', [EmployeeAdvanceController::class, 'destroy'])->middleware('permission:employees.edit')->name('employees.advances.destroy');

        // Employee leaves (paid/unpaid)
        Route::post('employees/{employee}/leaves', [EmployeeLeaveController::class, 'store'])->middleware('permission:employees.edit')->name('employees.leaves.store');
        Route::patch('employee-leaves/{leave}', [EmployeeLeaveController::class, 'update'])->middleware('permission:employees.edit')->name('employees.leaves.update');
        Route::delete('employee-leaves/{leave}', [EmployeeLeaveController::class, 'destroy'])->middleware('permission:employees.edit')->name('employees.leaves.destroy');
    });

    // ── Attendance, shifts & holidays ──────────────────────────
    Route::middleware('permission:attendance.view')->group(function () {
        Route::get('attendance', [AttendanceController::class, 'index'])->name('attendance.index');
        Route::get('attendance/print', [AttendanceController::class, 'print'])->name('attendance.print');

        Route::middleware('permission:attendance.manage')->group(function () {
            Route::post('attendance', [AttendanceController::class, 'store'])->name('attendance.store');
            Route::patch('attendance/weekly-off-days', [AttendanceController::class, 'updateWeeklyOffDays'])->name('attendance.weekly-off-days');
            Route::delete('attendance/{attendance}', [AttendanceController::class, 'destroy'])->name('attendance.destroy');

            Route::post('shifts', [ShiftController::class, 'store'])->name('shifts.store');
            Route::patch('shifts/{shift}', [ShiftController::class, 'update'])->name('shifts.update');
            Route::delete('shifts/{shift}', [ShiftController::class, 'destroy'])->name('shifts.destroy');

            Route::post('holidays', [HolidayController::class, 'store'])->name('holidays.store');
            Route::delete('holidays/{holiday}', [HolidayController::class, 'destroy'])->name('holidays.destroy');
        });
    });

    // ── Salaries ───────────────────────────────────────────────
    Route::middleware('permission:salaries.view')->group(function () {
        Route::get('salaries', [SalaryController::class, 'index'])->name('salaries.index');
        Route::post('salaries', [SalaryController::class, 'store'])->middleware('permission:salaries.create')->name('salaries.store');
        Route::patch('salaries/{salary}', [SalaryController::class, 'update'])->middleware('permission:salaries.edit')->name('salaries.update');
        Route::delete('salaries/{salary}', [SalaryController::class, 'destroy'])->middleware('permission:salaries.delete')->name('salaries.destroy');
        Route::patch('salaries/{salary}/pay', [SalaryController::class, 'markAsPaid'])->middleware('permission:salaries.edit')->name('salaries.pay');
    });

    // ── Payroll (monthly generation, roster & payslip) ─────────
    Route::middleware('permission:salaries.view')->group(function () {
        Route::get('payroll', [PayrollController::class, 'index'])->name('payroll.index');
        Route::get('payroll/roster', [PayrollController::class, 'roster'])->name('payroll.roster');
        Route::post('payroll/generate', [PayrollController::class, 'generate'])->middleware('permission:salaries.create')->name('payroll.generate');
        Route::patch('payroll/{salary}', [PayrollController::class, 'update'])->middleware('permission:salaries.edit')->name('payroll.update');
        Route::patch('payroll/{salary}/pay', [PayrollController::class, 'pay'])->middleware('permission:salaries.edit')->name('payroll.pay');
        Route::patch('payroll/{salary}/reset', [PayrollController::class, 'resetPayment'])->middleware('permission:salaries.edit')->name('payroll.reset');
        Route::delete('payroll/{salary}', [PayrollController::class, 'destroy'])->middleware('permission:salaries.delete')->name('payroll.destroy');
        Route::get('payroll/{salary}/payslip', [PayrollController::class, 'payslip'])->name('payroll.payslip');
    });

    // ── Accounting ─────────────────────────────────────────────
    Route::middleware('permission:finance.view')->group(function () {
        Route::get('accounting', [AccountingController::class, 'index'])->name('accounting.index');
        Route::post('accounting/fund', [AccountingController::class, 'addFund'])->name('accounting.fund');
    });

    // ── Financial Report (Payments + Lab + Expenses — NOT the ledger) ──
    Route::get('financial-report', [FinancialReportController::class, 'index'])
        ->middleware('permission:expense.view')
        ->name('financial-report.index');

    // Legacy finance/reports URLs now land on the DCMIS financial report
    // (the old ledger-based FinanceController/ReportController are retired).
    Route::redirect('/finance', '/financial-report')->name('finance.index');
    Route::redirect('/reports', '/financial-report')->name('reports.index');
});

require __DIR__.'/settings.php';
