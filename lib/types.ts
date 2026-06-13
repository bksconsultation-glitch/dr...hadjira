export type Patient = {
  id: string;
  full_name: string;
  phone: string;
  email?: string | null;
  birth_date?: string | null;
  gender?: "male" | "female" | null;
  address?: string | null;
  national_id?: string | null;
  medical_notes?: string | null;
  source?: string;
  created_at?: string;
  appointments?: Appointment[];
  visits?: Visit[];
};

export type Service = {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  duration_minutes: number;
  is_active: boolean;
  created_at?: string;
};

export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "no_show";

export type Appointment = {
  id: string;
  patient_id: string;
  service_id?: string | null;
  appointment_date: string;
  appointment_time: string;
  status: AppointmentStatus;
  notes?: string | null;
  source?: string;
  created_at?: string;
  patients?: { id: string; full_name: string; phone: string };
  services?: { id?: string; name: string; price: number; duration_minutes?: number } | null;
};

export type Visit = {
  id: string;
  patient_id: string;
  appointment_id?: string | null;
  visit_date: string;
  diagnosis?: string | null;
  treatment?: string | null;
  prescription?: string | null;
  doctor_notes?: string | null;
  follow_up_date?: string | null;
  created_at?: string;
  patients?: { id: string; full_name: string; phone: string };
};

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  pending: "في الانتظار",
  confirmed: "مؤكد",
  completed: "مكتمل",
  cancelled: "ملغى",
  no_show: "غياب",
};
