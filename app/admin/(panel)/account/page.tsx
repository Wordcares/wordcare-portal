import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { ChangePasswordForm } from "@/components/change-password-form";

export const metadata: Metadata = { title: "My Password" };

export default async function StaffAccountPage() {
  await requireStaff();
  return (
    <div className="max-w-xl">
      <PageHeader title="Change my password" />
      <Card><CardContent className="py-6"><ChangePasswordForm /></CardContent></Card>
    </div>
  );
}
