import React from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound } from "lucide-react";

/**
 * Skillora has no email delivery or password-reset token flow yet, so this
 * page explains that instead of pretending to send a reset link.
 */
export default function ForgotPasswordPage() {
  return (
    <div className="auth-shell">
      <div className="auth-card w-full max-w-md">
        <Link
          href="/login"
          className="mb-8 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to log in
        </Link>

        <div className="text-center">
          <span className="icon-tile mx-auto bg-surface">
            <KeyRound className="h-5 w-5" />
          </span>
          <span className="tag-mono mt-5 block">{"{ password help }"}</span>
          <h1 className="mt-2 text-[1.75rem] font-medium tracking-[-0.04em] text-slate-900">
            Forgot your password?
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            Resetting a password by email is not available on Skillora yet, so no reset link can be sent.
          </p>
        </div>

        <div className="mt-6 rounded-2xl bg-surface p-4 text-[13px] leading-relaxed text-ink-muted">
          <p className="font-medium text-ink">What you can do now</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Try signing in again with the email you registered with.</li>
            <li>Contact the Skillora team that runs your campus marketplace to recover access.</li>
          </ul>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <Link href="/login" className="btn btn-lg btn-primary w-full">
            Back to log in
          </Link>
          <Link href="/register" className="btn btn-lg btn-secondary w-full">
            Create a new account
          </Link>
        </div>
      </div>
    </div>
  );
}
