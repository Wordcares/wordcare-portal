import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getCurrentClient, getCurrentStaff } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Client Login" };

export default async function LoginPage() {
  if (await getCurrentClient()) redirect("/dashboard");
  if (await getCurrentStaff()) redirect("/admin");

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-14">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-lg">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-navy text-brand">
          <ShieldCheck className="size-6" />
        </span>
        <h1 className="mt-4 text-2xl font-bold">Client Login</h1>
        <p className="mt-1 text-sm text-slate-500">Log in with the passport number registered with Wordcare and your portal password.</p>
        <LoginForm />
      </div>
      <p className="mt-6 text-center text-xs text-slate-500">
        Wordcare staff? <a className="font-semibold text-navy hover:underline" href="/admin/login">Employee login</a>
      </p>
    </div>
  );
}
