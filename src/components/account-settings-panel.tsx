"use client";

import {
  CheckCircle2,
  Compass,
  Download,
  MailCheck,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useState } from "react";

type Props = {
  email: string;
  emailVerified: boolean;
  emailConfigured: boolean;
  hasPassword: boolean;
  targetSummary: string;
};

export function AccountSettingsPanel({
  email,
  emailVerified,
  emailConfigured,
  hasPassword,
  targetSummary,
}: Props) {
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [sendingVerify, setSendingVerify] = useState(false);

  const [confirmation, setConfirmation] = useState("");
  const [password, setPassword] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function handleResendVerification() {
    setSendingVerify(true);
    setVerifyMessage(null);
    setVerifyError(null);
    try {
      const response = await fetch("/api/auth/verify-email", { method: "POST" });
      const data = (await response.json()) as { ok?: boolean; alreadyVerified?: boolean; message?: string; error?: string };
      if (!response.ok) {
        setVerifyError(data.error ?? "Unable to send verification link.");
      } else if (data.alreadyVerified) {
        setVerifyMessage("Your email address is already verified.");
      } else {
        setVerifyMessage(data.message ?? "Verification link sent. Check your inbox.");
      }
    } catch {
      setVerifyError("Network error while sending verification email.");
    } finally {
      setSendingVerify(false);
    }
  }

  async function handleDeleteAccount(event: React.FormEvent) {
    event.preventDefault();
    setDeleteError(null);
    setDeleting(true);
    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmation: confirmation.trim(),
          password: password || undefined,
        }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok) {
        setDeleteError(data.error ?? "Could not delete account.");
        setDeleting(false);
        return;
      }
      await signOut({ callbackUrl: "/" });
    } catch {
      setDeleteError("Network error while deleting account.");
      setDeleting(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: "1.25rem", maxWidth: "820px" }}>
      {/* Study preferences */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Study plan &amp; exam target</h2>
            <p className="small-copy" style={{ margin: "0.25rem 0 0" }}>
              Current target: <strong>{targetSummary}</strong>
            </p>
          </div>
          <Link className="button" href="/onboarding?edit=1">
            <Compass size={16} aria-hidden="true" />
            <span>Update preferences</span>
          </Link>
        </div>
        <p className="small-copy" style={{ margin: "0.75rem 0 0" }}>
          Change your certification, target level, exam date, or daily study schedule at any time.
        </p>
      </section>

      {/* Email verification */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Email &amp; security</h2>
            <p className="small-copy" style={{ margin: "0.25rem 0 0" }}>
              Signed in as <strong>{email}</strong>
            </p>
          </div>
          {emailVerified ? (
            <span className="status-banner status-banner-ok" style={{ width: "fit-content", margin: 0, padding: "0.35rem 0.75rem" }}>
              <CheckCircle2 size={14} aria-hidden="true" />
              <span>Verified</span>
            </span>
          ) : (
            <span className="status-banner" style={{ width: "fit-content", margin: 0, padding: "0.35rem 0.75rem", background: "#fef3c7", color: "#92400e", borderColor: "#fde68a" }}>
              Unverified email
            </span>
          )}
        </div>

        {!emailVerified && (
          <div style={{ marginTop: "0.85rem", display: "grid", gap: "0.65rem" }}>
            <p className="small-copy" style={{ margin: 0 }}>
              Verify your email to keep your account recoverable and receive study updates when configured.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", alignItems: "center" }}>
              <button
                type="button"
                className="button button-secondary"
                disabled={sendingVerify || !emailConfigured}
                onClick={handleResendVerification}
              >
                <MailCheck size={16} aria-hidden="true" />
                <span>
                  {sendingVerify
                    ? "Sending..."
                    : emailConfigured
                      ? "Send verification email"
                      : "Email delivery not configured"}
                </span>
              </button>
              <Link className="text-link" href="/forgot-password">
                Reset password
              </Link>
            </div>
            {verifyMessage && <p className="form-success" style={{ margin: 0 }}>{verifyMessage}</p>}
            {verifyError && <p className="form-error" role="alert" style={{ margin: 0 }}>{verifyError}</p>}
          </div>
        )}
      </section>

      {/* Data portability */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Data export</h2>
            <p className="small-copy" style={{ margin: "0.25rem 0 0" }}>
              Download a JSON copy of your profile, study plans, practice attempts, mock scores, and bookmarks.
            </p>
          </div>
          <a className="button button-secondary" href="/api/account/export">
            <Download size={16} aria-hidden="true" />
            <span>Export JSON</span>
          </a>
        </div>
      </section>

      {/* Danger zone */}
      <section className="panel" style={{ borderColor: "#fecdd3", background: "#fffafa" }}>
        <div className="panel-head">
          <div>
            <h2 style={{ color: "#9f1239", display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
              <ShieldAlert size={18} aria-hidden="true" />
              <span>Delete account</span>
            </h2>
            <p className="small-copy" style={{ margin: "0.25rem 0 0" }}>
              Permanently remove your Fluentio account, study plans, and attempt history. This action cannot be undone.
            </p>
          </div>
        </div>

        <form onSubmit={handleDeleteAccount} style={{ marginTop: "1rem", display: "grid", gap: "0.85rem", maxWidth: "420px" }}>
          <div className="field">
            <label htmlFor="delete-confirm">Type DELETE MY ACCOUNT to confirm</label>
            <input
              id="delete-confirm"
              type="text"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              placeholder="DELETE MY ACCOUNT"
              required
              autoComplete="off"
              className="auth-input"
            />
          </div>

          {hasPassword && (
            <div className="field">
              <label htmlFor="delete-password">Current password</label>
              <input
                id="delete-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                className="auth-input"
              />
            </div>
          )}

          {deleteError && (
            <p className="form-error" role="alert" style={{ margin: 0 }}>
              {deleteError}
            </p>
          )}

          <button
            type="submit"
            className="button"
            disabled={deleting || confirmation.trim() !== "DELETE MY ACCOUNT"}
            style={{ background: "#be123c", borderColor: "#be123c", width: "fit-content" }}
          >
            <Trash2 size={16} aria-hidden="true" />
            <span>{deleting ? "Deleting account..." : "Permanently delete account"}</span>
          </button>
        </form>
      </section>
    </div>
  );
}
