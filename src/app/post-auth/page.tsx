import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * Backend post-authentication router:
 * - Unauthenticated -> /login
 * - First-time user (onboarding not finished) -> /onboarding (setup questions -> dashboard)
 * - Returning user clicking registration/Google register -> /dashboard?notice=already-registered
 * - Returning user logging in -> /dashboard
 */
export default async function PostAuthPage({ searchParams }: Props) {
  const [session, query] = await Promise.all([auth(), searchParams]);
  if (!session?.user?.id) {
    redirect("/login");
  }

  const profile = await prisma.userProfile.findUnique({
    where: { userId: session.user.id },
    select: { onboardingComplete: true },
  });

  if (!profile?.onboardingComplete) {
    redirect("/onboarding");
  }

  const intent = typeof query.intent === "string" ? query.intent : "login";
  if (intent === "register") {
    redirect("/dashboard?notice=already-registered");
  }

  redirect("/dashboard");
}
