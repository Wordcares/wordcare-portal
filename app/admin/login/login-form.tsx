"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Alert } from "@/components/ui/misc";
import type { ActionState } from "@/lib/action-state";
import { adminLoginAction } from "./actions";

export function AdminLoginForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(adminLoginAction, {});
  useEffect(() => {
    if (state.ok) window.location.assign("/admin");
  }, [state.ok]);
  return (
    <form action={action} className="mt-6 space-y-4">
      {state.error ? <Alert tone="error">{state.error}</Alert> : null}
      <Field label="Work email" htmlFor="email"><Input id="email" name="email" type="email" autoComplete="username" required /></Field>
      <Field label="Password" htmlFor="password"><Input id="password" name="password" type="password" autoComplete="current-password" required /></Field>
      <Button type="submit" className="w-full" size="lg" disabled={pending || state.ok}>Log in</Button>
      <p className="text-center text-sm">Forgot your password? Ask a Wordcare admin to reset it. · <Link href="/login" className="text-slate-500 hover:text-navy">Client login</Link></p>
    </form>
  );
}
