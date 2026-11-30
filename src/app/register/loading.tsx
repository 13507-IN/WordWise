import { AuthLayout } from "@/components/auth-layout";

export default function RegisterLoading() {
  return (
    <AuthLayout
      eyebrow="START YOUR JOURNEY"
      title="A language goal worth showing up for."
      description="Make a small, steady progress towards something meaningful"
      tags="話す · hablar · parler"
      watermark="あ"
    >
      <div className="auth-form" role="status" aria-live="polite">
        <div className="auth-header">
          <span className="auth-eyebrow">START YOUR JOURNEY</span>
          <h2 className="auth-title">Create your account.</h2>
          <p className="auth-intro">Save your exam target and build your daily study schedule.</p>
        </div>

        <div style={{ display: "grid", gap: "1.25rem" }}>
          <div>
            <div className="skeleton-line" style={{ width: "70px", height: "14px", marginBottom: "0.45rem" }} />
            <div className="skeleton-box" style={{ width: "100%", height: "44px" }} />
          </div>
          <div>
            <div className="skeleton-line" style={{ width: "90px", height: "14px", marginBottom: "0.45rem" }} />
            <div className="skeleton-box" style={{ width: "100%", height: "44px" }} />
          </div>
          <div>
            <div className="skeleton-line" style={{ width: "70px", height: "14px", marginBottom: "0.45rem" }} />
            <div className="skeleton-box" style={{ width: "100%", height: "44px" }} />
          </div>
          <div className="skeleton-box" style={{ width: "100%", height: "46px", marginTop: "0.5rem" }} />
        </div>
      </div>
    </AuthLayout>
  );
}
