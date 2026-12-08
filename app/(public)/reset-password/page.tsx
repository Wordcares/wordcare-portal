import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { Alert } from "@/components/ui/misc";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Set a new password" };

export default async function ResetPasswordPage() {
  const user = await getSessionUser();
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-lg">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-navy text-brand"><KeyRound className="size-6" /></span>
        <h1 className="mt-4 text-2xl font-bold">Set a new password</h1>
        {user ? (
          <ResetForm />
        ) : (
          <Alert tone="error" className="mt-6">
            Your reset link has expired. <Link href="/forgot-password" className="font-semibold underline">Request a new one</Link>.
          </Alert>
        )}
      </div>
    </div>
  );
}
