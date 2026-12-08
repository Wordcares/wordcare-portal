import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { ContactForm } from "@/components/contact-form";
import { ContactDetails } from "@/components/contact-details";
import { getCurrentClient } from "@/lib/auth";

export const metadata: Metadata = { title: "Contact Wordcare" };

export default async function ContactPage() {
  const client = await getCurrentClient();
  return (
    <div className="mx-auto max-w-5xl px-4 py-14">
      <h1 className="text-3xl font-bold">Contact Wordcare</h1>
      <p className="mt-2 text-slate-500">Questions about your application? Send us a message and your counsellor will get back to you.</p>
      <div className="mt-8 grid gap-6 md:grid-cols-[1fr_2fr]">
        <Card><CardContent className="py-6"><ContactDetails /></CardContent></Card>
        <Card><CardContent className="py-6"><ContactForm defaults={client ? { name: client.full_name, email: client.email, phone: client.phone } : undefined} /></CardContent></Card>
      </div>
    </div>
  );
}
