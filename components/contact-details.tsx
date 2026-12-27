import { Clock, Globe, Mail, MapPin, Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { CONTACT, OFFICE_HOURS } from "@/lib/contact";
import { CATEGORY_ORDER, COUNSELLORS, counsellorLink } from "@/lib/whatsapp";

export function ContactDetails() {
  const rows = [
    { icon: Phone, label: "Phone", value: CONTACT.phone },
    { icon: Mail, label: "Email", value: CONTACT.email },
    { icon: MapPin, label: "Office", value: CONTACT.address },
    { icon: Clock, label: "Office hours", value: OFFICE_HOURS },
    { icon: Globe, label: "Website", value: "wordcares.com" },
  ];
  return (
    <ul className="space-y-4">
      {rows.map(({ icon: Icon, label, value }) => (
        <li key={label} className="flex gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon className="size-5" /></span>
          <span>
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</span>
            <span className="text-sm font-medium text-navy">{value}</span>
          </span>
        </li>
      ))}
      {CATEGORY_ORDER.map((c) => (
        <li key={c} className="flex gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-success-50 text-whatsapp"><WhatsAppIcon className="size-5" /></span>
          <span>
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">{COUNSELLORS[c].label}</span>
            <a href={counsellorLink(c)} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-navy hover:underline">{COUNSELLORS[c].display}</a>
          </span>
        </li>
      ))}
    </ul>
  );
}

