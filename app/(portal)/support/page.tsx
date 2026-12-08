import type { Metadata } from "next";
import { requireClient } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { ContactForm } from "@/components/contact-form";
import { ContactDetails } from "@/components/contact-details";

export const metadata: Metadata = { title: "Contact Wordcare" };

export default async function SupportPage() {
  const client = await requireClient();
  return (
    <div>
      <PageHeader title="Contact Wordcare" description="Send a message to the Wordcare team. Your client ID is attached automatically." />
      <div className="grid gap-6 md:grid-cols-[1fr_2fr]">
        <Card><CardContent className="py-6"><ContactDetails /></CardContent></Card>
        <Card><CardContent className="py-6"><ContactForm defaults={{ name: client.full_name, email: client.email, phone: client.phone }} /></CardContent></Card>
      </div>
    </div>
  );
}
