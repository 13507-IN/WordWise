import { createHash } from "node:crypto";
import Link from "next/link";
import { AuthLayout } from "@/components/auth-layout";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function VerifyEmailPage({ searchParams }: Props) {
  const query = await searchParams;
  const rawToken = typeof query.token === "string" ? query.token.trim() : "";
  const rawEmail = typeof query.email === "string" ? query.email.trim().toLowerCase() : "";

  let status: "verified" | "invalid" = "invalid";
  let message = "This verification link is invalid or has expired.";

  if (rawToken && rawEmail) {
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    const record = await prisma.verificationToken.findUnique({
      where: { identifier_token: { identifier: rawEmail, token: tokenHash } },
    });

    if (record && record.expires > new Date()) {
      await prisma.$transaction([
        prisma.user.updateMany({
          where: { email: rawEmail },
          data: { emailVerified: new Date() },
        }),
        prisma.verificationToken.delete({
          where: { identifier_token: { identifier: rawEmail, token: tokenHash } },
        }),
      ]);
      status = "verified";
      message = "Your email address is now verified. Thank you for securing your Fluentio account.";
    }
  }

  return (
    <AuthLayout
      eyebrow="EMAIL VERIFICATION"
      title={status === "verified" ? "Email verified." : "Verification link expired."}
      description={message}
      watermark="✓"
    >
      <div style={{ display: "grid", gap: "1rem" }}>
        <p style={{ margin: 0, color: status === "verified" ? "#0f766e" : "#b91c1c", fontWeight: 600 }}>
          {message}
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
          <Link className="button" href="/dashboard">
            Go to dashboard
          </Link>
          <Link className="button button-secondary" href="/settings">
            Open settings
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
