import type { MetadataRoute } from "next";
import { getAppBaseUrl } from "@/lib/email";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getAppBaseUrl();
  const now = new Date();

  let examCodes = ["jlpt", "dele", "dalf"];
  try {
    const exams = await prisma.exam.findMany({ select: { code: true } });
    if (exams.length > 0) {
      examCodes = exams.map((exam) => exam.code.toLowerCase());
    }
  } catch {
    // Fall back cleanly if database is unavailable during static trace checks
  }

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/login`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/register`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
  ];

  const examRoutes: MetadataRoute.Sitemap = examCodes.map((code) => ({
    url: `${baseUrl}/exams/${code}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [...staticRoutes, ...examRoutes];
}
