import Link from "next/link";
import { Brand } from "@/components/brand";

export function AuthLayout({
  children,
  eyebrow = "YOUR NEXT CHAPTER",
  title = "A language goal worth showing up for.",
  description = "Make a small, steady progress towards something meaningful",
  tags = "話す · hablar · parler",
  watermark = "あ",
}: {
  children: React.ReactNode;
  eyebrow?: string;
  title?: string;
  description?: string;
  tags?: string;
  watermark?: string;
}) {
  return (
    <main className="auth-wrap">
      <aside className="auth-aside">
        <div className="auth-aside-header">
          <Brand inverse />
        </div>

        <div className="auth-aside-content">
          {eyebrow && <span className="auth-aside-eyebrow">{eyebrow}</span>}
          <h1 className="auth-aside-headline">{title}</h1>
          <p className="auth-aside-subtext">{description}</p>
          {tags && <div className="auth-aside-tags">{tags}</div>}
        </div>

        <div className="auth-aside-footer">
          <Link href="/" className="auth-back-link">
            ← Back to LinguaCamp
          </Link>
        </div>

        {watermark && (
          <span className="auth-aside-watermark" aria-hidden="true">
            {watermark}
          </span>
        )}
      </aside>

      <section className="auth-main">{children}</section>
    </main>
  );
}
