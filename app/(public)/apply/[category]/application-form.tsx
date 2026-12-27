"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, Loader } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Alert } from "@/components/ui/misc";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { FORMS, OTHER_OPTION, PASSPORT_STATUS, type Question } from "@/lib/application-form";
import type { AppCategory } from "@/lib/types";
import { counsellorLink } from "@/lib/whatsapp";
import { submitApplication, type ApplyState } from "../actions";

function Choice({ name, options, defaultValue = "", required = true }: { name: string; options: { value: string; label: string }[]; defaultValue?: string; required?: boolean }) {
  return (
    <Select id={name} name={name} required={required} defaultValue={defaultValue} className="h-11">
      <option value="">Please choose</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </Select>
  );
}

const plain = (values: string[]) => values.map((v) => ({ value: v, label: v }));

function QuestionField({ q }: { q: Question }) {
  return (
    <Field label={q.required ? `${q.label} *` : q.label} htmlFor={q.name}>
      {q.type === "select" ? (
        <Choice name={q.name} options={plain(q.options ?? [])} required={q.required} />
      ) : (
        <Input id={q.name} name={q.name} type={q.type} required={q.required} min={q.min} max={q.max} maxLength={200}
          placeholder={q.type === "month" ? "YYYY-MM" : q.placeholder} className="h-11" />
      )}
    </Field>
  );
}

export function ApplicationForm({ category, countries, services, destination }: { category: AppCategory; countries: string[]; services: string[]; destination?: string }) {
  const form = FORMS[category];
  const [state, setState] = useState<ApplyState>({});
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (state.reference) doneRef.current?.focus();
    else if (state.field) formRef.current?.querySelector<HTMLElement>(`[name="${state.field}"]`)?.focus();
  }, [state]);

  // Submitting by hand (not through the form's action) keeps the answers on screen if something needs fixing.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        setState(await submitApplication(category, data));
      } catch {
        setState({ error: "We could not reach the server. Please check your connection and try again." });
      }
    });
  }

  if (state.reference) {
    return (
      <Card className="mt-8">
        <CardContent className="space-y-4 px-6 py-10 text-center">
          <CheckCircle2 className="mx-auto size-12 text-success" />
          <h2 ref={doneRef} tabIndex={-1} className="text-2xl font-bold outline-none">We have received your application</h2>
          <p className="text-sm text-slate-600">Your reference number</p>
          <p className="select-all text-2xl font-bold tracking-wide text-navy">{state.reference}</p>
          <p className="mx-auto max-w-md text-sm text-slate-600">
            Please save this number. A Wordcare counsellor will contact you about the next steps, including registration and your portal login.
          </p>
          <Button asChild size="lg" className="bg-whatsapp hover:bg-whatsapp-600">
            <a href={counsellorLink(category, state.reference)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> Message your counsellor</a>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="mt-8 space-y-6">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <Card>
        <CardHeader><CardTitle>About you</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name *" htmlFor="full_name"><Input id="full_name" name="full_name" autoComplete="name" required maxLength={120} className="h-11" /></Field>
          <Field label="WhatsApp number *" htmlFor="phone"><Input id="phone" name="phone" type="tel" autoComplete="tel" required maxLength={30} placeholder="0300 1234567" className="h-11" /></Field>
          <Field label="Email *" htmlFor="email"><Input id="email" name="email" type="email" autoComplete="email" required maxLength={160} className="h-11" /></Field>
          <Field label="City *" htmlFor="city"><Input id="city" name="city" autoComplete="address-level2" required maxLength={80} className="h-11" /></Field>
          <Field label="Nationality *" htmlFor="nationality"><Input id="nationality" name="nationality" required maxLength={80} defaultValue="Pakistani" className="h-11" /></Field>
          <Field label="Do you have a passport? *" htmlFor="passport_status">
            <Choice name="passport_status" options={Object.entries(PASSPORT_STATUS).map(([value, label]) => ({ value, label }))} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{form.detailsTitle}</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label={`${form.serviceLabel} *`} htmlFor="service"><Choice name="service" options={plain([...services, OTHER_OPTION])} /></Field>
          <Field label="Destination country *" htmlFor="destination"><Choice name="destination" options={plain([...countries, OTHER_OPTION])} defaultValue={destination} /></Field>
          {form.questions.map((q) => <QuestionField key={q.name} q={q} />)}
          <Field label="Has any country refused you a visa? *" htmlFor="previous_refusal">
            <Choice name="previous_refusal" options={[{ value: "no", label: "No" }, { value: "yes", label: "Yes" }]} />
          </Field>
          <Field label="Anything else we should know?" htmlFor="message" className="sm:col-span-2"
            hint="Please do not write passport, CNIC or bank card numbers here.">
            <Textarea id="message" name="message" rows={4} maxLength={2000} />
          </Field>
        </CardContent>
      </Card>

      <label className="flex items-start gap-3 text-sm text-slate-700">
        <input type="checkbox" name="consent" required className="mt-0.5 size-5 shrink-0 accent-brand" />
        <span>
          I agree to the <Link href="/terms" target="_blank" className="font-semibold text-brand-600 underline">Terms</Link> and{" "}
          <Link href="/privacy" target="_blank" className="font-semibold text-brand-600 underline">Privacy Policy</Link>, and Wordcare may contact me by phone, WhatsApp or email.
        </span>
      </label>

      {state.error ? <Alert tone="error">{state.error}</Alert> : null}
      <Button type="submit" variant="brand" size="lg" className="w-full sm:w-auto" disabled={pending}>
        {pending ? <Loader className="animate-spin" /> : null} Send application
      </Button>
    </form>
  );
}
