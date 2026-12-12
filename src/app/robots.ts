import type { MetadataRoute } from "next";
import { getAppBaseUrl } from "@/lib/email";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppBaseUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/exams/", "/privacy", "/terms", "/login", "/register"],
        disallow: [
          "/api/",
          "/admin/",
          "/dashboard",
          "/practice",
          "/mocks",
          "/tutor",
          "/library",
          "/leaderboard",
          "/community",
          "/settings",
          "/onboarding",
          "/reset-password",
          "/verify-email",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
