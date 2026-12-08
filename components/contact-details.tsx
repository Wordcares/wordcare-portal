import { Clock, Globe, Mail, MapPin, Phone } from "lucide-react";
import { CONTACT } from "@/components/site-chrome";

export function ContactDetails() {
  const rows = [
    { icon: Phone, label: "Phone / WhatsApp", value: CONTACT.phone },
    { icon: Mail, label: "Email", value: CONTACT.email },
    { icon: MapPin, label: "Office", value: CONTACT.address },
    { icon: Clock, label: "Office hours", value: "Monday – Saturday, 10:00 – 18:00" },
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
    </ul>
  );
}

