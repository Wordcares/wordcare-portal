import type {
  AppCategory, AppStatus, ApptStatus, ApptType, AttestStatus, AttestType, DocStatus, PaymentStatus, RequestStatus, StaffRole, StageStatus,
} from "./types";

export type Tone = "success" | "progress" | "pending" | "warning" | "hold" | "danger" | "info";

type Meta = { label: string; tone: Tone };

export const CATEGORY: Record<AppCategory, { label: string; short: string }> = {
  study: { label: "Study Applications", short: "Study" },
  immigration: { label: "Immigration Applications", short: "Immigration" },
  visit: { label: "Visit Applications", short: "Visit" },
};

export const STAGE_STATUS: Record<StageStatus, Meta> = {
  pending: { label: "Pending", tone: "pending" },
  in_progress: { label: "In Progress", tone: "progress" },
  completed: { label: "Completed", tone: "success" },
  action_required: { label: "Action Required", tone: "warning" },
  on_hold: { label: "On Hold", tone: "hold" },
  not_applicable: { label: "Not Applicable", tone: "pending" },
  rejected: { label: "Rejected", tone: "danger" },
};

export const APP_STATUS: Record<AppStatus, Meta> = {
  active: { label: "Active", tone: "progress" },
  on_hold: { label: "On Hold", tone: "hold" },
  approved: { label: "Approved", tone: "success" },
  completed: { label: "Completed", tone: "success" },
  refused: { label: "Refused", tone: "danger" },
  withdrawn: { label: "Withdrawn", tone: "pending" },
  cancelled: { label: "Cancelled", tone: "pending" },
};

export const DOC_STATUS: Record<DocStatus, Meta> = {
  not_submitted: { label: "Not Submitted", tone: "pending" },
  received: { label: "Received", tone: "info" },
  under_review: { label: "Under Review", tone: "progress" },
  verified: { label: "Verified", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  resubmission_required: { label: "Resubmission Required", tone: "warning" },
  not_applicable: { label: "Not Applicable", tone: "pending" },
};

export const ATTEST_TYPE: Record<AttestType, string> = {
  ibcc: "IBCC",
  hec: "HEC",
  mofa: "MOFA",
  embassy_legalization: "Embassy Legalization",
  notary: "Notary Attestation",
  certified_translation: "Certified Translation",
  other: "Other",
};

export const ATTEST_STATUS: Record<AttestStatus, Meta> = {
  not_required: { label: "Not Required", tone: "pending" },
  pending: { label: "Pending", tone: "pending" },
  submitted: { label: "Submitted", tone: "info" },
  under_process: { label: "Under Process", tone: "progress" },
  completed: { label: "Completed", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
};

export const APPT_TYPE: Record<ApptType, string> = {
  embassy: "Embassy Appointment",
  visa_biometrics: "Visa Biometrics",
  visa_interview: "Visa Interview",
  university_interview: "University Interview",
  medical: "Medical Appointment",
  immigration: "Immigration Appointment",
  other: "Other",
};

export const APPT_STATUS: Record<ApptStatus, Meta> = {
  scheduled: { label: "Scheduled", tone: "info" },
  confirmed: { label: "Confirmed", tone: "success" },
  rescheduled: { label: "Rescheduled", tone: "warning" },
  completed: { label: "Completed", tone: "success" },
  cancelled: { label: "Cancelled", tone: "danger" },
  missed: { label: "Missed", tone: "danger" },
};

export const PAYMENT_STATUS: Record<PaymentStatus, Meta> = {
  pending: { label: "Pending", tone: "pending" },
  partially_paid: { label: "Partially Paid", tone: "warning" },
  paid: { label: "Paid", tone: "success" },
  refunded: { label: "Refunded", tone: "info" },
  cancelled: { label: "Cancelled", tone: "danger" },
};

export const REQUEST_STATUS: Record<RequestStatus, Meta> = {
  new: { label: "New", tone: "warning" },
  contacted: { label: "Contacted", tone: "info" },
  registered: { label: "Registered", tone: "success" },
  closed: { label: "Closed", tone: "pending" },
};

export const STAFF_ROLE: Record<StaffRole, { label: string; description: string }> = {
  super_admin: { label: "Super Admin", description: "Everything, including staff accounts and settings" },
  admin: { label: "Admin", description: "Everything, including staff accounts and settings" },
  application_manager: { label: "Application Manager", description: "Clients, applications, documents, appointments" },
  counsellor: { label: "Counsellor", description: "Clients, applications, documents, appointments" },
  finance: { label: "Finance", description: "Payments and receipts; read-only for cases" },
  viewer: { label: "Viewer", description: "Read-only access" },
};

export const toneClasses: Record<Tone, string> = {
  success: "bg-success-50 text-success ring-success/20",
  progress: "bg-brand-50 text-brand-600 ring-brand/20",
  pending: "bg-slate-100 text-slate-600 ring-slate-300/50",
  warning: "bg-brand-50 text-brand-600 ring-brand/30",
  hold: "bg-amber-50 text-amber ring-amber/20",
  danger: "bg-danger-50 text-danger ring-danger/20",
  info: "bg-navy-50 text-navy ring-navy/15",
};

export const toneDot: Record<Tone, string> = {
  success: "bg-success",
  progress: "bg-brand",
  pending: "bg-slate-300",
  warning: "bg-brand",
  hold: "bg-amber",
  danger: "bg-danger",
  info: "bg-navy",
};

export function enumOptions<T extends string>(map: Record<T, Meta | string>) {
  return (Object.keys(map) as T[]).map((value) => {
    const v = map[value];
    return { value, label: typeof v === "string" ? v : v.label };
  });
}
