"use client";

import { useActionState, useEffect, useRef } from "react";
import { Alert } from "@/components/ui/misc";
import type { ActionState } from "@/lib/action-state";
import { cn } from "@/lib/utils";

type ServerAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

/**
 * Wraps a server action: shows success / error messages, disables while saving,
 * and (optionally) clears the form after success.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  confirm,
  compact = false,
}: {
  action: ServerAction;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  confirm?: string;
  compact?: boolean;
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={ref}
      action={formAction}
      className={cn("relative", className)}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      <fieldset disabled={pending} className={cn("contents", pending && "opacity-70")}>
        {children}
      </fieldset>
      {state.error ? (
        compact ? <p className="mt-1 text-xs text-danger">{state.error}</p> : <Alert tone="error" className="mt-3">{state.error}</Alert>
      ) : null}
      {state.ok && state.message ? (
        compact ? (
          <p className="mt-1 text-xs text-success">
            {state.message}
            {state.secret ? <code className="ml-1 rounded bg-success-50 px-1.5 py-0.5 font-mono text-sm text-navy select-all">{state.secret}</code> : null}
          </p>
        ) : (
          <Alert tone="success" className="mt-3">
            {state.message}
            {state.secret ? (
              <span className="mt-2 block">
                <code className="rounded bg-white px-2 py-1 font-mono text-base text-navy ring-1 ring-success/30 select-all">{state.secret}</code>
                <span className="mt-1 block text-xs">Copy it now and give it to the client privately. It will not be shown again.</span>
              </span>
            ) : null}
            {state.href ? (
              <a href={state.href} className="mt-2 inline-block font-semibold underline">Open the client record →</a>
            ) : null}
          </Alert>
        )
      ) : null}
    </form>
  );
}
