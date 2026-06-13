import { AppointmentStatus, STATUS_LABELS } from "@/lib/types";

export default function StatusBadge({ status }: { status: AppointmentStatus }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABELS[status]}</span>;
}
