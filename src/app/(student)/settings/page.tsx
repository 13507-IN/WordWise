import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AccountSettingsPanel } from "@/components/account-settings-panel";
import { isEmailConfigured } from "@/lib/email";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Account & Settings",
};

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      email: true,
      emailVerified: true,
      passwordHash: true,
      profile: {
        select: {
          dailyStudyMinutes: true,
          targetLevel: {
            select: {
              code: true,
              exam: { select: { code: true, name: true } },
            },
          },
        },
      },
    },
  });

  if (!user) redirect("/login");

  const targetSummary = user.profile?.targetLevel
    ? `${user.profile.targetLevel.exam.code} ${user.profile.targetLevel.code} · ${user.profile.dailyStudyMinutes ?? 30} min/day`
    : "Not set yet";

  return (
    <div className="dashboard-page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Account</p>
          <h1>Account &amp; study settings</h1>
          <p className="page-intro">
            Manage your study preferences, email verification, data export, and account lifecycle.
          </p>
        </div>
      </div>

      <AccountSettingsPanel
        email={user.email}
        emailVerified={Boolean(user.emailVerified)}
        emailConfigured={isEmailConfigured()}
        hasPassword={Boolean(user.passwordHash)}
        targetSummary={targetSummary}
      />
    </div>
  );
}
