-- CreateEnum
CREATE TYPE "ConnectionStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED');

-- CreateEnum
CREATE TYPE "ChallengeStatus" AS ENUM ('PENDING', 'ACTIVE', 'COMPLETED', 'DECLINED');

-- AlterTable
ALTER TABLE "UserProfile" ADD COLUMN     "bio" TEXT,
ADD COLUMN     "leaderboardVisible" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "StudyConnection" (
    "id" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "addresseeId" TEXT NOT NULL,
    "status" "ConnectionStatus" NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudyConnection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudyCheer" (
    "id" TEXT NOT NULL,
    "fromUserId" TEXT NOT NULL,
    "toUserId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "badge" TEXT NOT NULL DEFAULT 'encourage',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudyCheer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudyChallenge" (
    "id" TEXT NOT NULL,
    "challengerId" TEXT NOT NULL,
    "opponentId" TEXT NOT NULL,
    "examLevelId" TEXT,
    "title" TEXT NOT NULL,
    "targetPoints" INTEGER NOT NULL DEFAULT 200,
    "durationDays" INTEGER NOT NULL DEFAULT 7,
    "status" "ChallengeStatus" NOT NULL DEFAULT 'PENDING',
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudyChallenge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StudyConnection_addresseeId_status_idx" ON "StudyConnection"("addresseeId", "status");

-- CreateIndex
CREATE INDEX "StudyConnection_requesterId_status_idx" ON "StudyConnection"("requesterId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "StudyConnection_requesterId_addresseeId_key" ON "StudyConnection"("requesterId", "addresseeId");

-- CreateIndex
CREATE INDEX "StudyCheer_toUserId_createdAt_idx" ON "StudyCheer"("toUserId", "createdAt");

-- CreateIndex
CREATE INDEX "StudyCheer_fromUserId_createdAt_idx" ON "StudyCheer"("fromUserId", "createdAt");

-- CreateIndex
CREATE INDEX "StudyChallenge_challengerId_status_idx" ON "StudyChallenge"("challengerId", "status");

-- CreateIndex
CREATE INDEX "StudyChallenge_opponentId_status_idx" ON "StudyChallenge"("opponentId", "status");

-- AddForeignKey
ALTER TABLE "StudyConnection" ADD CONSTRAINT "StudyConnection_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyConnection" ADD CONSTRAINT "StudyConnection_addresseeId_fkey" FOREIGN KEY ("addresseeId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyCheer" ADD CONSTRAINT "StudyCheer_fromUserId_fkey" FOREIGN KEY ("fromUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyCheer" ADD CONSTRAINT "StudyCheer_toUserId_fkey" FOREIGN KEY ("toUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyChallenge" ADD CONSTRAINT "StudyChallenge_challengerId_fkey" FOREIGN KEY ("challengerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyChallenge" ADD CONSTRAINT "StudyChallenge_opponentId_fkey" FOREIGN KEY ("opponentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyChallenge" ADD CONSTRAINT "StudyChallenge_examLevelId_fkey" FOREIGN KEY ("examLevelId") REFERENCES "ExamLevel"("id") ON DELETE SET NULL ON UPDATE CASCADE;
