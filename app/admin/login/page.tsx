import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { getCurrentStaff } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { AdminLoginForm } from "./login-form";

export const metadata: Metadata = { title: "Employee Login", robots: { index: false } };

export default async function AdminLoginPage() {
  if (await getCurrentStaff()) redirect("/admin");
  return (
    <div className="flex min-h-dvh items-center justify-center bg-navy px-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
        <Logo />
        <div className="mt-6 flex items-center gap-2">
          <Lock className="size-5 text-brand-600" />
          <h1 className="text-2xl font-bold">Employee Login</h1>
        </div>
        <p className="mt-1 text-sm text-slate-500">Wordcare staff only. All activity is logged.</p>
        <AdminLoginForm />
      </div>
    </div>
  );
}
