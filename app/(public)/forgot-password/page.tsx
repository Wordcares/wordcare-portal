"use client";

import { useState, use } from "react";
import Link from "next/link";
import { KeyRound, Loader } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Alert } from "@/components/ui/misc";

export default function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = use(searchParams);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const passport = String(new FormData(e.currentTarget).get("passport") ?? "");
    const res = await fetch("/api/auth/forgot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passport }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setMessage(data.message ?? "Please contact your Wordcare counsellor to reset your password.");
    setLoading(false);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-lg">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-navy text-brand"><KeyRound className="size-6" /></span>
        <h1 className="mt-4 text-2xl font-bold">Forgot your password?</h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter your passport number. If your account has an email address, we will send you a reset link.
        </p>
        {params.error ? (
          <Alert tone="error" className="mt-4">That reset link is invalid or has expired. Please request a new one.</Alert>
        ) : null}
        {message ? (
          <Alert tone="success" className="mt-6">{message}</Alert>
        ) : (
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <Field label="Passport Number" htmlFor="passport">
              <Input id="passport" name="passport" required autoCapitalize="characters" />
            </Field>
            <Button type="submit" variant="brand" className="w-full" disabled={loading}>
              {loading ? <Loader className="animate-spin" /> : null} Send reset link
            </Button>
          </form>
        )}
        <p className="mt-6 text-center text-sm">
          <Link href="/login" className="font-semibold text-navy hover:underline">Back to login</Link>
        </p>
      </div>
    </div>
  );
}
