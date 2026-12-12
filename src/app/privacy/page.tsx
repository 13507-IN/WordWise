import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="site-shell policy-page">
        <p className="eyebrow">Fluentio</p>
        <h1>Privacy overview</h1>
        <p className="page-intro">This page describes the data handled by this application prototype. It is product documentation, not legal advice or a substitute for a reviewed commercial privacy policy.</p>
        <section>
          <h2>Account and study data</h2>
          <p>Fluentio stores account details, examination preferences, preparation plans, practice attempts, mock answers and lesson progress in its configured PostgreSQL database. Authentication cookies are used to keep you signed in, and transient rate-limit counters protect authentication and API endpoints.</p>
        </section>
        <section>
          <h2>Optional providers</h2>
          <p>Google sign-in, transactional verification/password-reset emails, and the AI tutor operate only when their server-side credentials are configured. When the AI tutor is enabled, your current conversation messages and limited mistake context are sent to the configured AI provider to produce a response. AI chat transcripts are not saved permanently by this application.</p>
        </section>
        <section>
          <h2>Data export and account deletion</h2>
          <p>Signed-in learners can download a complete JSON copy of their account and study records or permanently delete their account at any time from{" "}
            <Link className="text-link" href="/settings">Account &amp; settings</Link>.
          </p>
        </section>
        <Link className="text-link" href="/">Return to Fluentio</Link>
      </main>
      <SiteFooter />
    </>
  );
}
