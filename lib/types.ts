export type AppCategory = "study" | "immigration" | "visit";
export type StageStatus = "pending" | "in_progress" | "completed" | "action_required" | "on_hold" | "not_applicable" | "rejected";
export type AppStatus = "active" | "on_hold" | "approved" | "completed" | "refused" | "withdrawn" | "cancelled";
export type DocStatus = "not_submitted" | "received" | "under_review" | "verified" | "rejected" | "resubmission_required" | "not_applicable";
export type AttestType = "ibcc" | "hec" | "mofa" | "embassy_legalization" | "notary" | "certified_translation" | "other";
export type AttestStatus = "not_required" | "pending" | "submitted" | "under_process" | "completed" | "rejected";
export type ApptType = "embassy" | "visa_biometrics" | "visa_interview" | "university_interview" | "medical" | "immigration" | "other";
export type ApptStatus = "scheduled" | "confirmed" | "rescheduled" | "completed" | "cancelled" | "missed";
export type PaymentStatus = "pending" | "partially_paid" | "paid" | "refunded" | "cancelled";
export type StaffRole = "super_admin" | "admin" | "application_manager" | "counsellor" | "finance" | "viewer";

export type RequestStatus = "new" | "contacted" | "registered" | "closed";

export type Staff = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: StaffRole;
  is_active: boolean;
  created_at: string;
};

export type Client = {
  id: string;
  client_code: string;
  auth_user_id: string | null;
  full_name: string;
  email: string | null;
  phone: string | null;
  date_of_birth: string | null;
  nationality: string | null;
  city: string | null;
  address: string | null;
  passport_last4: string | null;
  passport_expiry: string | null;
  profile_photo_path: string | null;
  counsellor_id: string | null;
  is_active: boolean;
  created_at: string;
};

export type Application = {
  id: string;
  application_ref: string;
  client_id: string;
  category: AppCategory;
  subcategory_id: string | null;
  country_code: string | null;
  institution: string | null;
  program: string | null;
  intake_date: string | null;
  manager_id: string | null;
  counsellor_id: string | null;
  status: AppStatus;
  status_note: string | null;
  created_at: string;
  updated_at: string;
};

export type Stage = {
  id: string;
  application_id: string;
  position: number;
  title: string;
  weight: number;
  status: StageStatus;
  client_remarks: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DocumentRow = {
  id: string;
  application_id: string;
  name: string;
  is_required: boolean;
  status: DocStatus;
  received_at: string | null;
  staff_remarks: string | null;
  client_upload_enabled: boolean;
  file_path: string | null;
  file_name: string | null;
  uploaded_by_client: boolean;
  position: number;
};

export type Attestation = {
  id: string;
  application_id: string;
  document_id: string | null;
  document_name: string;
  attest_type: AttestType;
  status: AttestStatus;
  submitted_on: string | null;
  completed_on: string | null;
  remarks: string | null;
};

export type Appointment = {
  id: string;
  application_id: string;
  appt_type: ApptType;
  institution: string | null;
  country_code: string | null;
  centre: string | null;
  address: string | null;
  appt_date: string;
  appt_time: string | null;
  reference_no: string | null;
  status: ApptStatus;
  instructions: string | null;
};

export type Payment = {
  id: string;
  application_id: string;
  invoice_no: string;
  description: string;
  currency: string;
  total_fee: number;
  amount_paid: number;
  outstanding: number;
  payment_date: string | null;
  payment_method: string | null;
  receipt_no: string | null;
  status: PaymentStatus;
  receipt_path: string | null;
  receipt_approved: boolean;
};

export type NotificationRow = {
  id: string;
  client_id: string;
  application_id: string | null;
  title: string;
  body: string | null;
  is_read: boolean;
  created_at: string;
};

export type AppEvent = {
  id: string;
  application_id: string;
  stage_id: string | null;
  event_type: string;
  title: string;
  details: string | null;
  visible_to_client: boolean;
  created_at: string;
};

export type Country = { code: string; name: string; is_active: boolean; sort_order: number };
export type Subcategory = { id: string; category: AppCategory; name: string; is_active: boolean; sort_order: number };

export type ApplicationRequest = {
  id: string;
  reference: string;
  category: AppCategory;
  full_name: string;
  phone: string;
  email: string;
  city: string;
  nationality: string;
  destination: string;
  service: string;
  passport_status: "yes" | "applied" | "no";
  previous_refusal: boolean;
  details: Record<string, string | number>;
  message: string | null;
  status: RequestStatus;
  created_at: string;
};
