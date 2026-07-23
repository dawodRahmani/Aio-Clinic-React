// Shared types for the Appointments module (Phase 2).
// Mirrors the backend props contract from AppointmentController / WaitingRoomController /
// AppointmentReminderController / NotificationController. Do not diverge from the server shape.

export type AppointmentStatus = 'scheduled' | 'completed' | 'cancelled';

export type CheckInStatus = 'scheduled' | 'arrived' | 'in_chair' | 'done' | 'no_show';

export interface DoctorOption {
    id: number;
    name: string;
}

export interface AppointmentPatient {
    id: number;
    full_name: string;
    patient_code: string | null;
    phone: string | null;
    email: string | null;
}

export interface AppointmentRow {
    id: number;
    patient: AppointmentPatient | null;
    dentist: DoctorOption | null;
    appointment_date: string; // "Y-m-d"
    appointment_time: string | null; // "HH:mm" (24h)
    status: AppointmentStatus;
    check_in_status: CheckInStatus;
    room: string | null;
    duration_minutes: number;
    arrived_at: string | null;
    called_at: string | null;
    in_chair_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface Paginated<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    meta?: {
        current_page: number;
        last_page: number;
        from: number | null;
        to: number | null;
        total: number;
        per_page: number;
    };
    // Laravel's default paginator also flattens these onto the root.
    current_page?: number;
    last_page?: number;
    total?: number;
    per_page?: number;
}

export interface AppointmentFilters {
    status?: AppointmentStatus | 'all';
    date?: string;
    search?: string;
}

/** Patient type-ahead result from GET appointments/search-patients?q= */
export interface PatientSearchResult {
    id: number;
    full_name: string;
    patient_code: string | null;
    phone: string | null;
}

/** GET appointments/{patient}/context — the Patient Context Panel payload. */
export interface PatientContext {
    id: number;
    full_name: string;
    surname: string | null;
    patient_code: string | null;
    blood_type: string | null;
    last_appointment: { date: string; status: AppointmentStatus } | null;
    outstanding_balance: number;
    active_plans_count: number;
    medical_alerts: string[];
}

/** appointment-reminders page rows. */
export interface ReminderRow extends AppointmentRow {
    time_until: string;
    hours_until: number;
    minutes_until: number;
}

export interface WaitingRoomGroups {
    expected: AppointmentRow[];
    arrived: AppointmentRow[];
    in_chair: AppointmentRow[];
    completed: AppointmentRow[];
    no_show: AppointmentRow[];
}

export interface NotificationItem {
    id: string;
    type: string;
    data: {
        appointment_id?: number;
        message: string;
        date?: string;
        time?: string;
    };
    read_at: string | null;
    created_at: string;
}

export interface SmtpSettings {
    smtp_host: string | null;
    smtp_port: number | string | null;
    smtp_username: string | null;
    smtp_password: string | null;
    smtp_encryption: 'tls' | 'ssl' | null;
    smtp_from_address: string | null;
    smtp_from_name: string | null;
    mail_enabled: boolean;
}
