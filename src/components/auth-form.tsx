"use client";

import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { startNavigationProgress } from "@/components/navigation-progress";

type Mode = "login" | "register" | "forgot" | "reset";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.03 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
      />
    </svg>
  );
}

export function AuthForm({
  mode,
  googleEnabled = false,
  initialValues,
  resetToken,
  initialError = "",
  initialEmail = "",
}: {
  mode: Mode;
  googleEnabled?: boolean;
  initialValues?: { examLevelId?: string; examDate?: string; dailyMinutes?: string };
  resetToken?: string;
  initialError?: string;
  initialEmail?: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState(initialError);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [redirectMessage, setRedirectMessage] = useState("");
  const redirectingRef = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);

    try {
      if (mode === "register") {
        const response = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        });
        const result = (await response.json()) as { error?: string };
        if (!response.ok) throw new Error(result.error ?? "Account creation failed.");
        const login = await signIn("credentials", { email, password, redirect: false });
        if (login?.error) throw new Error("Your account was created, but sign-in failed. Please sign in.");

        redirectingRef.current = true;
        setIsRedirecting(true);
        setRedirectMessage("Account ready! Setting up your study roadmap…");
        startNavigationProgress();

        const query = new URLSearchParams({
          ...(initialValues?.examLevelId ? { examLevelId: initialValues.examLevelId } : {}),
          ...(initialValues?.examDate ? { examDate: initialValues.examDate } : {}),
          ...(initialValues?.dailyMinutes ? { dailyMinutes: initialValues.dailyMinutes } : {}),
        }).toString();
        window.location.assign(query ? `/onboarding?${query}` : "/onboarding");
        return;
      }

      if (mode === "login") {
        const result = await signIn("credentials", { email, password, redirect: false });
        if (result?.code === "use_google") {
          throw new Error(
            "You previously registered with Google. Please follow that login method by clicking 'Continue with Google' below.",
          );
        }
        if (!result || result.error || result.ok === false) {
          throw new Error("Email or password is incorrect.");
        }

        redirectingRef.current = true;
        setIsRedirecting(true);
        setRedirectMessage("Signing in… Opening your dashboard");
        startNavigationProgress();

        window.location.assign("/post-auth?intent=login");
        return;
      }

      if (mode === "forgot") {
        const response = await fetch("/api/auth/password/forgot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const result = (await response.json()) as { error?: string; message?: string };
        if (!response.ok) throw new Error(result.error ?? "Could not send the reset link.");
        setMessage(result.message ?? "If the account exists, a reset link has been sent.");
        return;
      }

      if (password !== confirmPassword) throw new Error("The passwords do not match.");
      const response = await fetch("/api/auth/password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: resetToken, password }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not update your password.");
      setMessage("Your password has been updated. You can now sign in.");

      redirectingRef.current = true;
      setIsRedirecting(true);
      setRedirectMessage("Password updated! Taking you to sign in…");
      startNavigationProgress();
      window.setTimeout(() => router.replace("/login"), 800);
    } catch (caught) {
      redirectingRef.current = false;
      setIsRedirecting(false);
      setError(caught instanceof Error ? caught.message : "Something went wrong. Try again.");
    } finally {
      if (!redirectingRef.current) {
        setBusy(false);
      }
    }
  }

  const isRegister = mode === "register";
  const isForgot = mode === "forgot";
  const isReset = mode === "reset";

  const eyebrow = isRegister
    ? "START YOUR JOURNEY"
    : mode === "login"
    ? "GOOD TO SEE YOU"
    : isForgot
    ? "PASSWORD RECOVERY"
    : "SECURITY";

  const title = isRegister
    ? "Create your account."
    : mode === "login"
    ? "Welcome back."
    : isForgot
    ? "Reset your password."
    : "Choose a new password.";

  const intro = isRegister
    ? "Save your exam target and build your daily study schedule."
    : mode === "login"
    ? "Pick up where your last study session left off."
    : isForgot
    ? "We’ll send a one-time reset link if the account exists."
    : "Use at least 10 characters for your new password.";

  const isFormLocked = busy || isRedirecting;

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate={false}>
      <div className="auth-header">
        <span className="auth-eyebrow">{eyebrow}</span>
        <h2 className="auth-title">{title}</h2>
        <p className="auth-intro">{intro}</p>
      </div>

      {isRedirecting && (
        <div className="auth-redirect-notice" role="status" aria-live="polite">
          <span className="nav-inline-spinner" />
          <div>
            <strong>{redirectMessage}</strong>
            <p>Connecting your exam preparation roadmap…</p>
          </div>
        </div>
      )}

      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className="form-success" role="status">
          {message}
        </div>
      )}

      {isRegister && (
        <div className="auth-field">
          <label htmlFor="auth-name">Full name</label>
          <input
            id="auth-name"
            type="text"
            className="auth-input"
            autoComplete="name"
            required
            placeholder="e.g. Alex Chen"
            maxLength={80}
            disabled={isFormLocked}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
      )}

      {!isReset && (
        <div className="auth-field">
          <label htmlFor="auth-email">Email address</label>
          <input
            id="auth-email"
            type="email"
            className="auth-input"
            autoComplete="email"
            required
            placeholder="you@example.com"
            maxLength={254}
            disabled={isFormLocked}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
      )}

      {!isForgot && (
        <div className="auth-field">
          <label htmlFor="auth-password">{isReset ? "New password" : "Password"}</label>
          <div className="auth-password-wrapper">
            <input
              id="auth-password"
              type={showPassword ? "text" : "password"}
              className="auth-input auth-password-input"
              autoComplete={isRegister || isReset ? "new-password" : "current-password"}
              required
              placeholder={isRegister || isReset ? "At least 10 characters" : "Enter your password"}
              minLength={isRegister || isReset ? 10 : 1}
              maxLength={128}
              disabled={isFormLocked}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <button
              type="button"
              className="auth-eye-btn"
              onClick={() => setShowPassword((prev) => !prev)}
              tabIndex={-1}
              aria-label={showPassword ? "Hide password" : "Show password"}
              title={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
      )}

      {isReset && (
        <div className="auth-field">
          <label htmlFor="auth-confirm-password">Confirm new password</label>
          <div className="auth-password-wrapper">
            <input
              id="auth-confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              className="auth-input auth-password-input"
              autoComplete="new-password"
              required
              placeholder="Re-enter your password"
              minLength={10}
              maxLength={128}
              disabled={isFormLocked}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
            <button
              type="button"
              className="auth-eye-btn"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              tabIndex={-1}
              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              title={showConfirmPassword ? "Hide password" : "Show password"}
            >
              {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
      )}

      {mode === "login" && (
        <div className="auth-options-row">
          <label className="auth-checkbox-label">
            <input
              type="checkbox"
              className="auth-checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              disabled={isFormLocked}
            />
            <span>Remember me</span>
          </label>
          <Link
            href="/forgot-password"
            className="auth-forgot-link"
            tabIndex={isFormLocked ? -1 : 0}
          >
            Forgot password?
          </Link>
        </div>
      )}

      <button className="auth-submit-btn" type="submit" disabled={isFormLocked}>
        {isRedirecting ? (
          <>
            <span className="nav-inline-spinner" />
            <span>Loading dashboard…</span>
          </>
        ) : busy ? (
          <>
            <span className="nav-inline-spinner" />
            <span>Please wait…</span>
          </>
        ) : mode === "login" ? (
          <>
            <span>Log in</span>
            <ArrowRight size={17} aria-hidden="true" />
          </>
        ) : isRegister ? (
          <>
            <span>Create account</span>
            <ArrowRight size={17} aria-hidden="true" />
          </>
        ) : isForgot ? (
          "Send reset link"
        ) : (
          "Update password"
        )}
      </button>

      {googleEnabled && (mode === "login" || isRegister) && (
        <>
          <div className="auth-divider">
            <span>or</span>
          </div>

          <button
            className="auth-google-btn"
            type="button"
            disabled={isFormLocked}
            onClick={() => {
              redirectingRef.current = true;
              setIsRedirecting(true);
              setRedirectMessage(
                isRegister
                  ? "Connecting with Google… Checking your account"
                  : "Connecting with Google… Opening your dashboard",
              );
              startNavigationProgress();
              signIn("google", {
                redirectTo: isRegister ? "/post-auth?intent=register" : "/post-auth?intent=login",
              });
            }}
          >
            {isRedirecting && redirectMessage.includes("Google") ? (
              <>
                <span className="nav-inline-spinner" />
                <span>Connecting…</span>
              </>
            ) : (
              <>
                <GoogleIcon />
                <span>Continue with Google</span>
              </>
            )}
          </button>
        </>
      )}

      {!googleEnabled && (mode === "login" || isRegister) && (
        <p className="auth-hint-text">
          Google sign-in is available after an administrator adds OAuth credentials.
        </p>
      )}

      {(mode === "login" || isRegister) && (
        <p className="auth-footer-copy">
          {isRegister ? "Already have an account? " : "New to Fluentio? "}
          <Link
            href={isRegister ? "/login" : "/register"}
            className="auth-footer-link"
            tabIndex={isFormLocked ? -1 : 0}
            style={isFormLocked ? { pointerEvents: "none", opacity: 0.6 } : undefined}
          >
            {isRegister ? "Log in" : "Create an account"}
          </Link>
        </p>
      )}
    </form>
  );
}
