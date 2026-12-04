import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { CommunityHub } from "@/components/community-hub";
import { getMyCircleData, getPeerDirectoryData } from "@/lib/community";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function CommunityPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const profile = await prisma.userProfile.findUnique({
    where: { userId },
    include: {
      user: { select: { name: true } },
      targetLevel: { include: { exam: true } },
    },
  });
  if (!profile?.targetLevel) redirect("/onboarding");

  const [peers, circle] = await Promise.all([
    getPeerDirectoryData(userId, { filter: "recommended" }),
    getMyCircleData(userId),
  ]);

  return (
    <CommunityHub
      initial={{
        self: {
          userId,
          name: profile.user.name?.trim() || "Student",
          examCode: profile.targetLevel.exam.code,
          examName: profile.targetLevel.exam.name,
          levelCode: profile.targetLevel.code,
          levelName: profile.targetLevel.name,
        },
        peers: peers ?? [],
        circle,
      }}
    />
  );
}
