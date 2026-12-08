"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Alert } from "@/components/ui/misc";
import { resetPasswordAction, type ResetState } from "./actions";

export function ResetForm() {
  const [state, action, pending] = useActionState<ResetState, FormData>(resetPasswordAction, {});
  if (state.done) {
    return (
      <Alert tone="success" className="mt-6">
        Your password has been updated. <Link href={state.redirectTo ?? "/dashboard"} className="font-semibold underline">Continue to your portal</Link>.
      </Alert>
    );
  }
  return (
    <form action={action} className="mt-6 space-y-4">
      {state.error ? <Alert tone="error">{state.error}</Alert> : null}
      <Field label="New password" htmlFor="password" hint="At least 10 characters, with letters and numbers.">
        <Input id="password" name="password" type="password" autoComplete="new-password" required />
      </Field>
      <Field label="Confirm new password" htmlFor="confirm">
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
      </Field>
      <Button type="submit" variant="brand" className="w-full" disabled={pending}>Save new password</Button>
    </form>
  );
}
