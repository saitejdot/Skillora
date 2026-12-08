import React from "react";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";

/**
 * Skillora does not issue password-reset links yet (there is no reset token
 * API or email delivery), so there is nothing this page could verify or save.
 * It says so rather than showing a form that changes nothing.
 */
export default function ResetPasswordPage() {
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
            <Lock className="h-5 w-5" />
          </span>
          <span className="tag-mono mt-5 block">{"{ reset unavailable }"}</span>
          <h1 className="mt-2 text-[1.75rem] font-medium tracking-[-0.04em] text-slate-900">
            Password reset is not available
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            Skillora does not send password-reset links yet, so this page cannot change a password. Your current password still works.
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-3">
          <Link href="/login" className="btn btn-lg btn-primary w-full">
            Go to log in
          </Link>
          <Link href="/forgot-password" className="btn btn-lg btn-secondary w-full">
            Password help
          </Link>
        </div>
      </div>
    </div>
  );
}
