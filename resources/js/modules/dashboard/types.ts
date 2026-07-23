// ── Dashboard page contract (DashboardController@index) ──────────────────────

export type AppointmentStatus =
    | 'scheduled'
    | 'completed'
    | 'cancelled'
    | 'no_show';

export type VisitStatus = 'paid' | 'unpaid';

export interface DashboardStatsData {
    // Existing keys (kept)
    totalPatients: number;
    todayAppointments: number;
    todayVisits: number;
    unpaidVisits: number;
    todayIncome: number;
    monthIncome: number;

    // Phase 8 — DCMIS stat set
    patientsThisMonth: number;
    activeAppointments: number;
    appointmentsToday: number;
    appointmentsThisWeek: number;
    appointmentsThisMonth: number;
    totalCollected: number;
    totalRemaining: number;
    labPaid: number;
    pendingLabPayments: number;
    monthlyExpenses: number;
}

export interface ExpenseChartData {
    labels: string[];
    series: number[];
}

export interface PatientsTrendData {
    labels: string[];
    data: number[];
}

export interface RecentPatient {
    id: number;
    patient_code: string | null;
    full_name: string;
    phone: string | null;
    formatted_date: string | null;
}

export interface RecentAppointment {
    id: number;
    patient_name: string;
    appointment_date: string | null;
    formatted_date: string | null;
    time: string | null;
    status: AppointmentStatus;
}

export interface TodayAppointment {
    id: number;
    time: string | null;
    status: AppointmentStatus;
    reason: string | null;
    patient_name: string;
    doctor_name: string | null;
}

export interface RecentVisit {
    id: number;
    visit_date: string;
    patient_name: string;
    doctor_name: string | null;
    diagnosis: string | null;
    fee: number;
    status: VisitStatus;
}
