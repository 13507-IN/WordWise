import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthLayout } from "@/components/auth-layout";
import { auth, googleSignInEnabled } from "@/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function RegisterPage({ searchParams }: Props) {
  const [session, query] = await Promise.all([auth(), searchParams]);
  if (session?.user?.id) {
    const profile = await prisma.userProfile.findUnique({
      where: { userId: session.user.id },
      select: { onboardingComplete: true },
    });
    redirect(profile?.onboardingComplete ? "/dashboard?notice=already-registered" : "/onboarding");
  }

  return (
    <AuthLayout
      eyebrow="START YOUR JOURNEY"
      title="A language goal worth showing up for."
      description="Make a small, steady progress towards something meaningful"
      tags="話す · hablar · parler"
      watermark="あ"
    >
      <AuthForm
        mode="register"
        googleEnabled={googleSignInEnabled}
        initialValues={{
          examLevelId: typeof query.examLevelId === "string" ? query.examLevelId : undefined,
          examDate: typeof query.examDate === "string" ? query.examDate : undefined,
          dailyMinutes: typeof query.dailyMinutes === "string" ? query.dailyMinutes : undefined,
        }}
      />
    </AuthLayout>
  );
}
