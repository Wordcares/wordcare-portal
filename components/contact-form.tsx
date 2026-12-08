"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Alert } from "@/components/ui/misc";
import { sendContactMessage, type ContactState } from "@/app/(public)/contact/actions";

export function ContactForm({ defaults }: { defaults?: { name?: string; email?: string | null; phone?: string | null } }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContactMessage, {});
  if (state.ok) return <Alert tone="success">Thank you. Your message has been sent and the Wordcare team will contact you soon.</Alert>;
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      {state.error ? <Alert tone="error" className="sm:col-span-2">{state.error}</Alert> : null}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <Field label="Full name" htmlFor="name"><Input id="name" name="name" required defaultValue={defaults?.name} /></Field>
      <Field label="Phone / WhatsApp" htmlFor="phone"><Input id="phone" name="phone" defaultValue={defaults?.phone ?? ""} /></Field>
      <Field label="Email" htmlFor="email"><Input id="email" name="email" type="email" defaultValue={defaults?.email ?? ""} /></Field>
      <Field label="Subject" htmlFor="subject"><Input id="subject" name="subject" /></Field>
      <Field label="Message" htmlFor="message" className="sm:col-span-2"><Textarea id="message" name="message" rows={5} required /></Field>
      <div className="sm:col-span-2"><Button type="submit" variant="brand" disabled={pending}>Send message</Button></div>
    </form>
  );
}
