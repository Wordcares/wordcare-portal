import type { Client, Staff } from "@/lib/types";
import { Field, Input, Select, Textarea } from "@/components/ui/form";

/** Shared fields for the register / edit client forms. */
export function ClientFields({ client, staff, cnic }: { client?: Partial<Client>; staff: Pick<Staff, "id" | "full_name">[]; cnic?: string | null }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Full name *" htmlFor="full_name"><Input id="full_name" name="full_name" required defaultValue={client?.full_name} /></Field>
      <Field label="Email" htmlFor="email" hint="Needed for self-service password reset."><Input id="email" name="email" type="email" defaultValue={client?.email ?? ""} /></Field>
      <Field label="Phone / WhatsApp" htmlFor="phone"><Input id="phone" name="phone" defaultValue={client?.phone ?? ""} /></Field>
      <Field label="CNIC" htmlFor="cnic"><Input id="cnic" name="cnic" placeholder="35202-0000000-0" defaultValue={cnic ?? ""} /></Field>
      <Field label="Date of birth" htmlFor="date_of_birth"><Input id="date_of_birth" name="date_of_birth" type="date" defaultValue={client?.date_of_birth ?? ""} /></Field>
      <Field label="Nationality" htmlFor="nationality"><Input id="nationality" name="nationality" defaultValue={client?.nationality ?? "Pakistani"} /></Field>
      <Field label="City" htmlFor="city"><Input id="city" name="city" defaultValue={client?.city ?? ""} /></Field>
      <Field label="Passport expiry" htmlFor="passport_expiry"><Input id="passport_expiry" name="passport_expiry" type="date" defaultValue={client?.passport_expiry ?? ""} /></Field>
      <Field label="Assigned counsellor" htmlFor="counsellor_id">
        <Select id="counsellor_id" name="counsellor_id" defaultValue={client?.counsellor_id ?? ""}>
          <option value="">Not assigned</option>
          {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
        </Select>
      </Field>
      <Field label="Address" htmlFor="address" className="sm:col-span-2"><Textarea id="address" name="address" rows={2} defaultValue={client?.address ?? ""} /></Field>
    </div>
  );
}
