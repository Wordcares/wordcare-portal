import Link from "next/link";
import { ArrowRight, Bell, Briefcase, CalendarDays, FileCheck2, GraduationCap, Lock, Plane, Workflow } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProgressRing } from "@/components/progress-ring";

const categories = [
  { icon: GraduationCap, title: "Study Applications", text: "University admissions, student visas, foundation and language courses in the UK, Europe, Australia, Canada and more." },
  { icon: Briefcase, title: "Immigration Applications", text: "Work permits, job seeker and digital nomad visas, residence permits, family reunification and more." },
  { icon: Plane, title: "Visit Applications", text: "Tourist, family, business, medical and event visit visas, from documents to embassy appointment." },
];

const features = [
  { icon: Workflow, title: "Live application timeline", text: "See every stage of your case and what happens next." },
  { icon: FileCheck2, title: "Document checklist", text: "Know which documents are received, verified or still needed." },
  { icon: CalendarDays, title: "Appointments", text: "Embassy, biometrics and interview dates in one place." },
  { icon: Bell, title: "Instant updates", text: "Get notified whenever your counsellor updates your file." },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden bg-navy text-white">
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-brand/20 blur-3xl" aria-hidden />
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
          <div>
            <p className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-brand">
              Wordcare Client Portal
            </p>
            <h1 className="text-4xl font-extrabold leading-tight text-white md:text-5xl">
              Track your application, <span className="text-brand">every step of the way.</span>
            </h1>
            <p className="mt-4 max-w-lg text-lg text-white/75">
              Wordcare Immigration &amp; Education clients can log in with their passport number to follow their study,
              immigration or visit visa case in real time.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="brand" size="lg">
                <Link href="/login">Client Login <ArrowRight /></Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="border-white/30 bg-transparent text-white hover:bg-white/10">
                <Link href="/contact">Contact Wordcare</Link>
              </Button>
            </div>
            <p className="mt-6 flex items-center gap-2 text-sm text-white/60">
              <Lock className="size-4" /> Secure, encrypted access. Your documents stay private.
            </p>
          </div>
          <div className="mx-auto w-full max-w-sm rounded-3xl bg-white p-6 text-slate-800 shadow-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Example</p>
            <p className="font-semibold text-navy">MSc Data Science · United Kingdom</p>
            <div className="my-4 flex justify-center">
              <ProgressRing percent={65} size={180} />
            </div>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-success" /> Offer Letter Received</li>
              <li className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-brand" /> Visa Documentation</li>
              <li className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-slate-300" /> Embassy Appointment</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-bold">Three ways we help you move abroad</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {categories.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-card border border-slate-200 bg-white p-6 shadow-sm">
              <span className="flex size-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon className="size-6" /></span>
              <h3 className="mt-4 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-center text-3xl font-bold">Everything about your case, in one place</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-card bg-surface p-5">
                <Icon className="size-6 text-brand-600" />
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-slate-600">{text}</p>
              </div>
            ))}
          </div>
          <div className="mt-12 rounded-3xl bg-navy px-6 py-10 text-center text-white">
            <h3 className="text-2xl font-bold text-white">Already a Wordcare client?</h3>
            <p className="mt-2 text-white/70">Use the passport number and password provided by your counsellor.</p>
            <Button asChild variant="brand" size="lg" className="mt-6">
              <Link href="/login">Log in to your portal <ArrowRight /></Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
