import Link from "next/link";
import { ArrowRight, Briefcase, GraduationCap, Plane } from "lucide-react";
import type { AppCategory } from "@/lib/types";
import { CATEGORY_ORDER } from "@/lib/whatsapp";

const CARDS: Record<AppCategory, { icon: typeof Plane; title: string; text: string }> = {
  study: { icon: GraduationCap, title: "Study", text: "University admissions, student visas, foundation and language courses in the UK, Europe, Australia, Canada and more." },
  visit: { icon: Plane, title: "Visit", text: "Tourist, family, business, medical and event visit visas, from documents to embassy appointment." },
  immigration: { icon: Briefcase, title: "Immigration", text: "Work permits, job seeker and digital nomad visas, residence permits, family reunification and more." },
};

export function CategoryCards() {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {CATEGORY_ORDER.map((category) => {
        const { icon: Icon, title, text } = CARDS[category];
        return (
          <Link key={category} href={`/apply/${category}`} className="group flex flex-col rounded-card border border-slate-200 bg-white p-6 shadow-sm transition hover:border-brand hover:shadow-md">
            <span className="flex size-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon className="size-6" /></span>
            <h3 className="mt-4 text-lg font-semibold">{title}</h3>
            <p className="mt-2 flex-1 text-sm text-slate-600">{text}</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 group-hover:underline">Apply for {title.toLowerCase()} <ArrowRight className="size-4" /></span>
          </Link>
        );
      })}
    </div>
  );
}
