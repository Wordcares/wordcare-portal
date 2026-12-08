import type { Metadata } from "next";
import { requireClient } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { ChangePasswordForm } from "@/components/change-password-form";

export const metadata: Metadata = { title: "Change Password" };

export default async function AccountPage() {
  await requireClient();
  return (
    <div className="max-w-xl">
      <PageHeader title="Change Password" description="Choose a strong password you don't use anywhere else." />
      <Card><CardContent className="py-6"><ChangePasswordForm /></CardContent></Card>
    </div>
  );
}
