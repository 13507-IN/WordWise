import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthLayout } from "@/components/auth-layout";
import { auth, googleSignInEnabled } from "@/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function mapLoginError(code: string | undefined): string | undefined {
  if (code === "use-email" || code === "OAuthAccountNotLinked") {
    return "You originally registered with email and password. Follow that login method and sign in with your password below.";
  }
  if (code === "AccessDenied") {
    return "Sign-in was cancelled or could not be completed. Please try again with your original login method.";
  }
  if (code === "link-failed") {
    return "We couldn't finish linking Google to your existing account. Please try again, or reset your password to sign in.";
  }
  return undefined;
}

export default async function LoginPage({ searchParams }: Props) {
  const [session, query] = await Promise.all([auth(), searchParams]);
  if (session?.user?.id) {
    const profile = await prisma.userProfile.findUnique({
      where: { userId: session.user.id },
      select: { onboardingComplete: true },
    });
    redirect(profile?.onboardingComplete ? "/dashboard" : "/onboarding");
  }

  const errorCode = typeof query.error === "string" ? query.error : undefined;
  const initialEmail = typeof query.email === "string" ? query.email : undefined;

  return (
    <AuthLayout
      eyebrow="YOUR NEXT CHAPTER"
      title="A language goal worth showing up for."
      description="Make a small, steady progress towards something meaningful"
      tags="話す · hablar · parler"
      watermark="あ"
    >
      <AuthForm
        mode="login"
        googleEnabled={googleSignInEnabled}
        initialError={mapLoginError(errorCode)}
        initialEmail={initialEmail}
      />
    </AuthLayout>
  );
}
