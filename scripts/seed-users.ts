import "dotenv/config";
import dns from "node:dns/promises";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { AttemptStatus, PlanStatus, PrismaClient, TaskStatus, UserRole } from "../src/generated/prisma/client";
import { buildPlanTasks } from "../src/lib/plan";

let seedPrisma: PrismaClient | null = null;

async function getPrisma(): Promise<PrismaClient> {
  if (seedPrisma) return seedPrisma;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to run seed-users.ts.");
  }

  const parsed = new URL(connectionString);
  const origHost = parsed.hostname;

  try {
    await dns.lookup(origHost);
    seedPrisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
    return seedPrisma;
  } catch {
    // Fallback to public DNS resolver when local network DNS refuses Neon's CNAME
    const resolver = new dns.Resolver();
    resolver.setServers(["2001:4860:4860::8888", "8.8.8.8", "1.1.1.1"]);
    const ipv6 = await resolver.resolve6(origHost).catch(() => [] as string[]);
    const ipv4 = ipv6.length ? [] : await resolver.resolve4(origHost).catch(() => [] as string[]);
    const resolvedIp = ipv6[0] ?? ipv4[0];
    if (!resolvedIp) {
      throw new Error(`Could not resolve database host: ${origHost}`);
    }

    const poolConfig = {
      host: resolvedIp,
      port: Number(parsed.port || 5432),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, ""),
      ssl: {
        rejectUnauthorized: true,
        servername: origHost,
      },
    };
    seedPrisma = new PrismaClient({ adapter: new PrismaPg(poolConfig) });
    return seedPrisma;
  }
}

type CandidateSeed = {
  name: string;
  email: string;
  country: string;
  timezone: string;
  preferredExam: "JLPT" | "DELE" | "DALF";
  preferredLevel?: string;
  dailyMinutes: number;
  daysSinceSignup: number;
  daysUntilExam: number;
  accuracyRate: number;
  consistencyRate: number;
  schedulePreference: "Morning" | "Afternoon" | "Evening" | "Flexible";
  preferredDays: number[];
  proficiency: "Beginner" | "Elementary" | "Intermediate" | "Upper-Intermediate";
};

const REALISTIC_USERS: CandidateSeed[] = [
  // --- INDIA (14) ---
  {
    name: "Aarav Sharma",
    email: "aarav.sharma98@gmail.com",
    country: "India",
    timezone: "Asia/Kolkata",
    preferredExam: "JLPT",
    preferredLevel: "N5",
    dailyMinutes: 45,
    daysSinceSignup: 24,
    daysUntilExam: 62,
    accuracyRate: 0.84,
    consistencyRate: 0.88,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Beginner",
  },
  {
    name: "Priya Nair",
    email: "priya.nair@outlook.com",
    country: "India",
    timezone: "Asia/Kolkata",
    preferredExam: "JLPT",
    preferredLevel: "N4",
    dailyMinutes: 60,
    daysSinceSignup: 21,
    daysUntilExam: 54,
    accuracyRate: 0.88,
    consistencyRate: 0.92,
    schedulePreference: "Morning",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Elementary",
  },
  {
    name: "Rohan Kulkarni",
    email: "rohan.kulkarni@gmail.com",
    country: "India",
    timezone: "Asia/Kolkata",
    preferredExam: "JLPT",
    preferredLevel: "N3",
    dailyMinutes: 60,
    daysSinceSignup: 19,
    daysUntilExam: 78,
    accuracyRate: 0.76,
    consistencyRate: 0.8,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5],
    proficiency: "Intermediate",
  },
  {
    name: "Ananya Iyer",
    email: "ananya.iyer04@gmail.com",
    country: "India",
    timezone: "Asia/Kolkata",
    preferredExam: "DELE",
    preferredLevel: "B1",
    dailyMinutes: 30,
    daysSinceSignup: 18,
    daysUntilExam: 48,
    accuracyRate: 0.82,
    consistencyRate: 0.85,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Intermediate",
  },
  {
    name: "Vikramaditya Deshmukh",
    email: "vikram.deshmukh@yahoo.com",
    country: "India",
    timezone: "Asia/Kolkata",
    preferredExam: "JLPT",
    preferredLevel: "N5",
    dailyMinutes: 30,
    daysSinceSignup: 15,
    daysUntilExam: 90,
    accuracyRate: 0.72,
    consistencyRate: 0.75,
    schedulePreference: "Flexible",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Beginner",
  },
  {
    name: "Sneha Chatterjee",
    email: "sneha.chatterjee@gmail.com",
    country: "India",
    timezone: "Asia/Kolkata",
    preferredExam: "DALF",
    preferredLevel: "C1",
    dailyMinutes: 45,
    daysSinceSignup: 14,
    daysUntilExam: 67,
    accuracyRate: 0.86,
    consistencyRate: 0.89,
    schedulePreference: "Morning",
    preferredDays: [1, 2, 3, 4, 5],
    proficiency: "Upper-Intermediate",
  },
  {
    name: "Karthik Subramanian",
    email: "karthik.subramanian@proton.me",
    country: "India",
    timezone: "Asia/Kolkata",
    preferredExam: "JLPT",
    preferredLevel: "N4",
    dailyMinutes: 45,
    daysSinceSignup: 13,
    daysUntilExam: 44,
    accuracyRate: 0.79,
    consistencyRate: 0.82,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Elementary",
  },
  {
    name: "Meera Patel",
    email: "meera.patel95@gmail.com",
    country: "India",
    timezone: "Asia/Kolkata",
    preferredExam: "DELE",
    preferredLevel: "A2",
    dailyMinutes: 30,
    daysSinceSignup: 11,
    daysUntilExam: 50,
    accuracyRate: 0.81,
    consistencyRate: 0.84,
    schedulePreference: "Afternoon",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Elementary",
  },
  {
    name: "Siddharth Verma",
    email: "siddharth.verma@outlook.com",
    country: "India",
    timezone: "Asia/Kolkata",
    preferredExam: "JLPT",
    preferredLevel: "N5",
    dailyMinutes: 90,
    daysSinceSignup: 10,
    daysUntilExam: 38,
    accuracyRate: 0.91,
    consistencyRate: 0.95,
    schedulePreference: "Morning",
    preferredDays: [0, 1, 2, 3, 4, 5, 6],
    proficiency: "Beginner",
  },
  {
    name: "Divya Krishnan",
    email: "divya.krishnan@gmail.com",
    country: "India",
    timezone: "Asia/Kolkata",
    preferredExam: "JLPT",
    preferredLevel: "N3",
    dailyMinutes: 45,
    daysSinceSignup: 9,
    daysUntilExam: 82,
    accuracyRate: 0.74,
    consistencyRate: 0.78,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5],
    proficiency: "Intermediate",
  },
  {
    name: "Aditya Joshi",
    email: "aditya.joshi.pune@gmail.com",
    country: "India",
    timezone: "Asia/Kolkata",
    preferredExam: "DELE",
    preferredLevel: "B2",
    dailyMinutes: 60,
    daysSinceSignup: 7,
    daysUntilExam: 71,
    accuracyRate: 0.83,
    consistencyRate: 0.86,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Intermediate",
  },
  {
    name: "Niharika Gupta",
    email: "niharika.gupta@gmail.com",
    country: "India",
    timezone: "Asia/Kolkata",
    preferredExam: "JLPT",
    preferredLevel: "N5",
    dailyMinutes: 30,
    daysSinceSignup: 6,
    daysUntilExam: 96,
    accuracyRate: 0.68,
    consistencyRate: 0.7,
    schedulePreference: "Flexible",
    preferredDays: [1, 2, 3, 4, 5],
    proficiency: "Beginner",
  },
  {
    name: "Pranav Menon",
    email: "pranav.menon@hotmail.com",
    country: "India",
    timezone: "Asia/Kolkata",
    preferredExam: "JLPT",
    preferredLevel: "N4",
    dailyMinutes: 45,
    daysSinceSignup: 4,
    daysUntilExam: 58,
    accuracyRate: 0.77,
    consistencyRate: 0.85,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Elementary",
  },
  {
    name: "Kavya Reddy",
    email: "kavya.reddy@gmail.com",
    country: "India",
    timezone: "Asia/Kolkata",
    preferredExam: "DALF",
    preferredLevel: "C1",
    dailyMinutes: 30,
    daysSinceSignup: 2,
    daysUntilExam: 105,
    accuracyRate: 0.8,
    consistencyRate: 0.9,
    schedulePreference: "Morning",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Upper-Intermediate",
  },

  // --- BANGLADESH (8) ---
  {
    name: "Tanvir Ahmed",
    email: "tanvir.ahmed.bd@gmail.com",
    country: "Bangladesh",
    timezone: "Asia/Dhaka",
    preferredExam: "JLPT",
    preferredLevel: "N5",
    dailyMinutes: 60,
    daysSinceSignup: 23,
    daysUntilExam: 55,
    accuracyRate: 0.85,
    consistencyRate: 0.9,
    schedulePreference: "Evening",
    preferredDays: [0, 1, 2, 3, 4, 6],
    proficiency: "Beginner",
  },
  {
    name: "Nusrat Jahan",
    email: "nusrat.jahan.dhk@gmail.com",
    country: "Bangladesh",
    timezone: "Asia/Dhaka",
    preferredExam: "JLPT",
    preferredLevel: "N4",
    dailyMinutes: 45,
    daysSinceSignup: 20,
    daysUntilExam: 64,
    accuracyRate: 0.87,
    consistencyRate: 0.88,
    schedulePreference: "Morning",
    preferredDays: [0, 1, 2, 3, 4, 6],
    proficiency: "Elementary",
  },
  {
    name: "Nafis Rahman",
    email: "nafis.rahman99@outlook.com",
    country: "Bangladesh",
    timezone: "Asia/Dhaka",
    preferredExam: "JLPT",
    preferredLevel: "N5",
    dailyMinutes: 45,
    daysSinceSignup: 16,
    daysUntilExam: 49,
    accuracyRate: 0.74,
    consistencyRate: 0.79,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Beginner",
  },
  {
    name: "Tasnim Akter",
    email: "tasnim.akter@gmail.com",
    country: "Bangladesh",
    timezone: "Asia/Dhaka",
    preferredExam: "DELE",
    preferredLevel: "A2",
    dailyMinutes: 30,
    daysSinceSignup: 14,
    daysUntilExam: 72,
    accuracyRate: 0.78,
    consistencyRate: 0.82,
    schedulePreference: "Afternoon",
    preferredDays: [0, 1, 2, 3, 4],
    proficiency: "Elementary",
  },
  {
    name: "Mahmudul Hasan",
    email: "mahmudul.hasan@yahoo.com",
    country: "Bangladesh",
    timezone: "Asia/Dhaka",
    preferredExam: "JLPT",
    preferredLevel: "N3",
    dailyMinutes: 90,
    daysSinceSignup: 12,
    daysUntilExam: 41,
    accuracyRate: 0.89,
    consistencyRate: 0.94,
    schedulePreference: "Evening",
    preferredDays: [0, 1, 2, 3, 4, 5, 6],
    proficiency: "Intermediate",
  },
  {
    name: "Farhana Yasmin",
    email: "farhana.yasmin@gmail.com",
    country: "Bangladesh",
    timezone: "Asia/Dhaka",
    preferredExam: "JLPT",
    preferredLevel: "N5",
    dailyMinutes: 30,
    daysSinceSignup: 9,
    daysUntilExam: 84,
    accuracyRate: 0.71,
    consistencyRate: 0.76,
    schedulePreference: "Morning",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Beginner",
  },
  {
    name: "Rafiqul Islam",
    email: "rafiqul.islam.ctg@gmail.com",
    country: "Bangladesh",
    timezone: "Asia/Dhaka",
    preferredExam: "JLPT",
    preferredLevel: "N4",
    dailyMinutes: 60,
    daysSinceSignup: 5,
    daysUntilExam: 60,
    accuracyRate: 0.82,
    consistencyRate: 0.88,
    schedulePreference: "Evening",
    preferredDays: [0, 1, 2, 3, 4, 6],
    proficiency: "Elementary",
  },
  {
    name: "Sabina Chowdhury",
    email: "sabina.chowdhury@proton.me",
    country: "Bangladesh",
    timezone: "Asia/Dhaka",
    preferredExam: "DALF",
    preferredLevel: "C1",
    dailyMinutes: 30,
    daysSinceSignup: 3,
    daysUntilExam: 98,
    accuracyRate: 0.75,
    consistencyRate: 0.85,
    schedulePreference: "Flexible",
    preferredDays: [1, 2, 3, 4, 5],
    proficiency: "Upper-Intermediate",
  },

  // --- UNITED STATES (10) ---
  {
    name: "Emily Carter",
    email: "emily.carter@icloud.com",
    country: "United States",
    timezone: "America/New_York",
    preferredExam: "DELE",
    preferredLevel: "B1",
    dailyMinutes: 30,
    daysSinceSignup: 26,
    daysUntilExam: 52,
    accuracyRate: 0.86,
    consistencyRate: 0.89,
    schedulePreference: "Morning",
    preferredDays: [1, 2, 3, 4, 5],
    proficiency: "Intermediate",
  },
  {
    name: "Marcus Johnson",
    email: "marcus.j.chi@gmail.com",
    country: "United States",
    timezone: "America/Chicago",
    preferredExam: "JLPT",
    preferredLevel: "N5",
    dailyMinutes: 45,
    daysSinceSignup: 22,
    daysUntilExam: 68,
    accuracyRate: 0.79,
    consistencyRate: 0.83,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Beginner",
  },
  {
    name: "Sophia Martinez",
    email: "sophia.martinez@gmail.com",
    country: "United States",
    timezone: "America/Los_Angeles",
    preferredExam: "DALF",
    preferredLevel: "C1",
    dailyMinutes: 45,
    daysSinceSignup: 19,
    daysUntilExam: 45,
    accuracyRate: 0.9,
    consistencyRate: 0.91,
    schedulePreference: "Morning",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Upper-Intermediate",
  },
  {
    name: "Liam O'Connor",
    email: "liam.oconnor@outlook.com",
    country: "United States",
    timezone: "America/New_York",
    preferredExam: "JLPT",
    preferredLevel: "N4",
    dailyMinutes: 30,
    daysSinceSignup: 17,
    daysUntilExam: 74,
    accuracyRate: 0.73,
    consistencyRate: 0.77,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5],
    proficiency: "Elementary",
  },
  {
    name: "Chloe Kim",
    email: "chloe.kim.la@gmail.com",
    country: "United States",
    timezone: "America/Los_Angeles",
    preferredExam: "DELE",
    preferredLevel: "B2",
    dailyMinutes: 60,
    daysSinceSignup: 15,
    daysUntilExam: 59,
    accuracyRate: 0.88,
    consistencyRate: 0.92,
    schedulePreference: "Afternoon",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Intermediate",
  },
  {
    name: "Ethan Brooks",
    email: "ethan.brooks@yahoo.com",
    country: "United States",
    timezone: "America/Denver",
    preferredExam: "JLPT",
    preferredLevel: "N3",
    dailyMinutes: 45,
    daysSinceSignup: 12,
    daysUntilExam: 81,
    accuracyRate: 0.75,
    consistencyRate: 0.78,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5],
    proficiency: "Intermediate",
  },
  {
    name: "Hannah Nguyen",
    email: "hannah.nguyen@icloud.com",
    country: "United States",
    timezone: "America/Los_Angeles",
    preferredExam: "DELE",
    preferredLevel: "A2",
    dailyMinutes: 30,
    daysSinceSignup: 8,
    daysUntilExam: 65,
    accuracyRate: 0.81,
    consistencyRate: 0.84,
    schedulePreference: "Morning",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Elementary",
  },
  {
    name: "Noah Morales",
    email: "noah.morales@gmail.com",
    country: "United States",
    timezone: "America/New_York",
    preferredExam: "JLPT",
    preferredLevel: "N5",
    dailyMinutes: 20,
    daysSinceSignup: 6,
    daysUntilExam: 110,
    accuracyRate: 0.67,
    consistencyRate: 0.72,
    schedulePreference: "Flexible",
    preferredDays: [1, 2, 3, 4, 5],
    proficiency: "Beginner",
  },
  {
    name: "Maya Robinson",
    email: "maya.robinson@proton.me",
    country: "United States",
    timezone: "America/Chicago",
    preferredExam: "DALF",
    preferredLevel: "C2",
    dailyMinutes: 60,
    daysSinceSignup: 4,
    daysUntilExam: 88,
    accuracyRate: 0.84,
    consistencyRate: 0.9,
    schedulePreference: "Morning",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Upper-Intermediate",
  },
  {
    name: "Caleb Wright",
    email: "caleb.wright@gmail.com",
    country: "United States",
    timezone: "America/New_York",
    preferredExam: "DELE",
    preferredLevel: "B1",
    dailyMinutes: 30,
    daysSinceSignup: 2,
    daysUntilExam: 77,
    accuracyRate: 0.78,
    consistencyRate: 0.85,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5],
    proficiency: "Intermediate",
  },

  // --- UNITED KINGDOM (8) ---
  {
    name: "Oliver Bennett",
    email: "oliver.bennett@yahoo.co.uk",
    country: "United Kingdom",
    timezone: "Europe/London",
    preferredExam: "DELE",
    preferredLevel: "B2",
    dailyMinutes: 45,
    daysSinceSignup: 25,
    daysUntilExam: 51,
    accuracyRate: 0.85,
    consistencyRate: 0.88,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Intermediate",
  },
  {
    name: "Amelia Clarke",
    email: "amelia.clarke@outlook.com",
    country: "United Kingdom",
    timezone: "Europe/London",
    preferredExam: "DALF",
    preferredLevel: "C1",
    dailyMinutes: 45,
    daysSinceSignup: 21,
    daysUntilExam: 63,
    accuracyRate: 0.89,
    consistencyRate: 0.92,
    schedulePreference: "Morning",
    preferredDays: [1, 2, 3, 4, 5],
    proficiency: "Upper-Intermediate",
  },
  {
    name: "Harry Thompson",
    email: "harry.thompson@gmail.com",
    country: "United Kingdom",
    timezone: "Europe/London",
    preferredExam: "JLPT",
    preferredLevel: "N5",
    dailyMinutes: 30,
    daysSinceSignup: 17,
    daysUntilExam: 70,
    accuracyRate: 0.76,
    consistencyRate: 0.8,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Beginner",
  },
  {
    name: "Isla Campbell",
    email: "isla.campbell@icloud.com",
    country: "United Kingdom",
    timezone: "Europe/London",
    preferredExam: "DELE",
    preferredLevel: "A2",
    dailyMinutes: 30,
    daysSinceSignup: 14,
    daysUntilExam: 46,
    accuracyRate: 0.83,
    consistencyRate: 0.86,
    schedulePreference: "Afternoon",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Elementary",
  },
  {
    name: "George Davies",
    email: "george.davies@gmail.com",
    country: "United Kingdom",
    timezone: "Europe/London",
    preferredExam: "JLPT",
    preferredLevel: "N4",
    dailyMinutes: 60,
    daysSinceSignup: 11,
    daysUntilExam: 57,
    accuracyRate: 0.8,
    consistencyRate: 0.84,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5],
    proficiency: "Elementary",
  },
  {
    name: "Charlotte Evans",
    email: "charlotte.evans@hotmail.co.uk",
    country: "United Kingdom",
    timezone: "Europe/London",
    preferredExam: "DALF",
    preferredLevel: "C2",
    dailyMinutes: 30,
    daysSinceSignup: 8,
    daysUntilExam: 92,
    accuracyRate: 0.87,
    consistencyRate: 0.88,
    schedulePreference: "Morning",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Upper-Intermediate",
  },
  {
    name: "Jack Whitaker",
    email: "jack.whitaker@gmail.com",
    country: "United Kingdom",
    timezone: "Europe/London",
    preferredExam: "DELE",
    preferredLevel: "B1",
    dailyMinutes: 30,
    daysSinceSignup: 5,
    daysUntilExam: 66,
    accuracyRate: 0.72,
    consistencyRate: 0.79,
    schedulePreference: "Flexible",
    preferredDays: [1, 2, 3, 4, 5],
    proficiency: "Intermediate",
  },
  {
    name: "Poppy Harrison",
    email: "poppy.harrison@outlook.com",
    country: "United Kingdom",
    timezone: "Europe/London",
    preferredExam: "JLPT",
    preferredLevel: "N5",
    dailyMinutes: 45,
    daysSinceSignup: 3,
    daysUntilExam: 85,
    accuracyRate: 0.84,
    consistencyRate: 0.9,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Beginner",
  },

  // --- INTERNATIONAL / OTHER CONTINENTS (10) ---
  {
    name: "Haruto Sato",
    email: "haruto.sato@gmail.com",
    country: "Japan",
    timezone: "Asia/Tokyo",
    preferredExam: "DELE",
    preferredLevel: "B1",
    dailyMinutes: 45,
    daysSinceSignup: 22,
    daysUntilExam: 53,
    accuracyRate: 0.88,
    consistencyRate: 0.93,
    schedulePreference: "Morning",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Intermediate",
  },
  {
    name: "Sofia Fernandez",
    email: "sofia.fernandez@gmail.com",
    country: "Spain",
    timezone: "Europe/Madrid",
    preferredExam: "DALF",
    preferredLevel: "C1",
    dailyMinutes: 45,
    daysSinceSignup: 20,
    daysUntilExam: 61,
    accuracyRate: 0.9,
    consistencyRate: 0.91,
    schedulePreference: "Afternoon",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Upper-Intermediate",
  },
  {
    name: "Lucas Dubois",
    email: "lucas.dubois@proton.me",
    country: "France",
    timezone: "Europe/Paris",
    preferredExam: "JLPT",
    preferredLevel: "N4",
    dailyMinutes: 60,
    daysSinceSignup: 18,
    daysUntilExam: 47,
    accuracyRate: 0.81,
    consistencyRate: 0.86,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Elementary",
  },
  {
    name: "Mateus Silva",
    email: "mateus.silva@gmail.com",
    country: "Brazil",
    timezone: "America/Sao_Paulo",
    preferredExam: "DELE",
    preferredLevel: "B2",
    dailyMinutes: 30,
    daysSinceSignup: 15,
    daysUntilExam: 73,
    accuracyRate: 0.84,
    consistencyRate: 0.82,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5],
    proficiency: "Intermediate",
  },
  {
    name: "Clara Weber",
    email: "clara.weber@gmx.de",
    country: "Germany",
    timezone: "Europe/Berlin",
    preferredExam: "JLPT",
    preferredLevel: "N3",
    dailyMinutes: 45,
    daysSinceSignup: 13,
    daysUntilExam: 56,
    accuracyRate: 0.79,
    consistencyRate: 0.87,
    schedulePreference: "Morning",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Intermediate",
  },
  {
    name: "Daniel Okafor",
    email: "daniel.okafor@gmail.com",
    country: "Nigeria",
    timezone: "Africa/Lagos",
    preferredExam: "DALF",
    preferredLevel: "C1",
    dailyMinutes: 60,
    daysSinceSignup: 11,
    daysUntilExam: 69,
    accuracyRate: 0.85,
    consistencyRate: 0.89,
    schedulePreference: "Morning",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Upper-Intermediate",
  },
  {
    name: "Min-ji Park",
    email: "minji.park@naver.com",
    country: "South Korea",
    timezone: "Asia/Seoul",
    preferredExam: "JLPT",
    preferredLevel: "N2",
    dailyMinutes: 90,
    daysSinceSignup: 9,
    daysUntilExam: 42,
    accuracyRate: 0.92,
    consistencyRate: 0.95,
    schedulePreference: "Evening",
    preferredDays: [0, 1, 2, 3, 4, 5, 6],
    proficiency: "Upper-Intermediate",
  },
  {
    name: "Noah Tremblay",
    email: "noah.tremblay@icloud.com",
    country: "Canada",
    timezone: "America/Toronto",
    preferredExam: "DELE",
    preferredLevel: "A2",
    dailyMinutes: 30,
    daysSinceSignup: 7,
    daysUntilExam: 79,
    accuracyRate: 0.76,
    consistencyRate: 0.81,
    schedulePreference: "Evening",
    preferredDays: [1, 2, 3, 4, 5],
    proficiency: "Elementary",
  },
  {
    name: "Aisyah Rahman",
    email: "aisyah.rahman@gmail.com",
    country: "Indonesia",
    timezone: "Asia/Jakarta",
    preferredExam: "JLPT",
    preferredLevel: "N5",
    dailyMinutes: 45,
    daysSinceSignup: 5,
    daysUntilExam: 64,
    accuracyRate: 0.8,
    consistencyRate: 0.86,
    schedulePreference: "Morning",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Beginner",
  },
  {
    name: "Lachlan Reid",
    email: "lachlan.reid@outlook.com",
    country: "Australia",
    timezone: "Australia/Sydney",
    preferredExam: "JLPT",
    preferredLevel: "N4",
    dailyMinutes: 30,
    daysSinceSignup: 1,
    daysUntilExam: 95,
    accuracyRate: 0.78,
    consistencyRate: 0.88,
    schedulePreference: "Afternoon",
    preferredDays: [1, 2, 3, 4, 5, 6],
    proficiency: "Elementary",
  },
];

// Deterministic pseudo-random generator for reproducible, natural data distribution
function makeRng(seedInput: string) {
  let h = 2166136261;
  for (let i = 0; i < seedInput.length; i += 1) {
    h ^= seedInput.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function utcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

async function inspectDatabase() {
  const prisma = await getPrisma();
  const [totalUsers, levels, totalLessons, totalQuestions, totalQuestionAttempts, totalMockAttempts] =
    await Promise.all([
      prisma.user.count(),
      prisma.examLevel.findMany({
        select: {
          id: true,
          code: true,
          name: true,
          exam: { select: { code: true, name: true } },
          _count: { select: { questions: true, mockExams: true, sections: true } },
        },
        orderBy: [{ exam: { code: "asc" } }, { sortOrder: "asc" }],
      }),
      prisma.lesson.count(),
      prisma.question.count(),
      prisma.questionAttempt.count(),
      prisma.mockAttempt.count(),
    ]);

  console.log(
    JSON.stringify(
      {
        totalUsers,
        totalLessons,
        totalQuestions,
        totalQuestionAttempts,
        totalMockAttempts,
        levels,
      },
      null,
      2,
    ),
  );
}

async function main() {
  const prisma = await getPrisma();
  if (process.argv.includes("--inspect")) {
    await inspectDatabase();
    return;
  }

  console.log(`Preparing to seed ${REALISTIC_USERS.length} international student accounts...`);

  const levels = await prisma.examLevel.findMany({
    include: {
      exam: true,
      sections: { orderBy: { sortOrder: "asc" } },
      modules: {
        include: {
          lessons: {
            where: { published: true },
            select: { id: true, title: true },
          },
        },
      },
      questions: {
        include: {
          options: { orderBy: { sortOrder: "asc" } },
        },
      },
      mockExams: {
        include: {
          questions: {
            include: {
              question: {
                include: {
                  options: { orderBy: { sortOrder: "asc" } },
                },
              },
            },
            orderBy: { sortOrder: "asc" },
          },
        },
      },
    },
  });

  if (!levels.length) {
    throw new Error("No exam levels found in database. Run `npm run db:seed` first.");
  }

  const levelByKey = new Map<string, (typeof levels)[number]>();
  const levelsByExam = new Map<string, (typeof levels)>();
  for (const lvl of levels) {
    levelByKey.set(`${lvl.exam.code}:${lvl.code}`, lvl);
    const list = levelsByExam.get(lvl.exam.code) ?? [];
    list.push(lvl);
    levelsByExam.set(lvl.exam.code, list);
  }

  // Fallback level with questions
  const levelWithQuestions = levels.find((l) => l.questions.length > 0) ?? levels[0];

  const existingUsers = await prisma.user.findMany({
    where: { email: { in: REALISTIC_USERS.map((u) => u.email.toLowerCase()) } },
    select: { email: true },
  });
  const existingEmailSet = new Set(existingUsers.map((u) => u.email.toLowerCase()));

  // One shared bcrypt hash for test-login if needed (never exposed in UI)
  const defaultPasswordHash = await bcrypt.hash("FluentioStudy!2026", 10);
  const now = new Date();
  const todayUtc = utcDay(now);

  let createdUsers = 0;
  let skippedUsers = 0;
  let totalQuestionAttemptsCreated = 0;
  let totalMockAttemptsCreated = 0;
  let totalTasksCompleted = 0;

  for (const seed of REALISTIC_USERS) {
    const email = seed.email.toLowerCase();
    if (existingEmailSet.has(email)) {
      skippedUsers += 1;
      continue;
    }

    const rng = makeRng(email);
    const createdAt = new Date(now.getTime() - seed.daysSinceSignup * 86_400_000 - Math.floor(rng() * 43_200_000));
    const examDate = new Date(todayUtc.getTime() + seed.daysUntilExam * 86_400_000);

    // Resolve target exam level (prefer exact match, then any level in that exam with questions, then fallback)
    let targetLevel = seed.preferredLevel
      ? levelByKey.get(`${seed.preferredExam}:${seed.preferredLevel}`)
      : undefined;

    if (!targetLevel || targetLevel.questions.length === 0) {
      const sameExamLevels = levelsByExam.get(seed.preferredExam) ?? [];
      targetLevel = sameExamLevels.find((l) => l.questions.length > 0) ?? targetLevel ?? levelWithQuestions;
    }

    const levelLessons = targetLevel.modules.flatMap((m) =>
      m.lessons.map((lesson) => ({ id: lesson.id, title: lesson.title, skill: m.skill })),
    );

    const planTasks = buildPlanTasks({
      startDate: createdAt,
      examDate,
      dailyMinutes: seed.dailyMinutes,
      preferredDays: seed.preferredDays,
      sections: targetLevel.sections,
      lessons: levelLessons,
    });

    // Cap stored daily tasks to a practical window so seeding 50 plans is fast and tidy
    const cappedTasks = planTasks.slice(0, 45);

    const user = await prisma.user.create({
      data: {
        name: seed.name,
        email,
        emailVerified: createdAt,
        passwordHash: defaultPasswordHash,
        role: UserRole.STUDENT,
        createdAt,
        profile: {
          create: {
            preferredLanguage: "en",
            targetLevelId: targetLevel.id,
            currentProficiency: seed.proficiency,
            examDate,
            dailyStudyMinutes: seed.dailyMinutes,
            preferredDays: seed.preferredDays,
            schedulePreference: seed.schedulePreference,
            onboardingComplete: true,
            timezone: seed.timezone,
            createdAt,
          },
        },
        studyPlans: {
          create: {
            examLevelId: targetLevel.id,
            startsAt: utcDay(createdAt),
            examDate,
            dailyMinutes: seed.dailyMinutes,
            status: PlanStatus.ACTIVE,
            generationInputs: {
              country: seed.country,
              preferredDays: seed.preferredDays,
              schedulePreference: seed.schedulePreference,
            },
            generatedAt: createdAt,
            createdAt,
            tasks: {
              create: cappedTasks.map((task) => {
                const isPastOrToday = task.date.getTime() <= todayUtc.getTime();
                const shouldComplete = isPastOrToday && rng() < seed.consistencyRate;
                if (shouldComplete) totalTasksCompleted += 1;
                return {
                  lessonId: task.lessonId,
                  date: task.date,
                  title: task.title,
                  description: task.description,
                  skill: task.skill,
                  estimatedMinutes: task.estimatedMinutes,
                  sortOrder: task.sortOrder,
                  status: shouldComplete ? TaskStatus.COMPLETED : TaskStatus.TODO,
                  completedAt: shouldComplete
                    ? new Date(task.date.getTime() + Math.floor(rng() * 64_800_000))
                    : null,
                };
              }),
            },
          },
        },
      },
      select: { id: true },
    });

    // Complete 1-3 published lessons in this level
    if (levelLessons.length > 0) {
      const countToComplete = Math.min(levelLessons.length, 1 + Math.floor(rng() * 3));
      const lessonRows = levelLessons.slice(0, countToComplete).map((lesson, idx) => ({
        userId: user.id,
        lessonId: lesson.id,
        completedAt: new Date(
          createdAt.getTime() + Math.min(seed.daysSinceSignup, idx + 1) * 86_400_000,
        ),
      }));
      await prisma.lessonProgress.createMany({
        data: lessonRows,
        skipDuplicates: true,
      });
    }

    // Create realistic QuestionAttempt records
    const pool = targetLevel.questions;
    if (pool.length > 0) {
      const attemptCount = Math.min(pool.length * 2, 8 + Math.floor(rng() * 18));
      const attemptData: {
        userId: string;
        questionId: string;
        selectedOptionId: string;
        isCorrect: boolean;
        elapsedSeconds: number;
        attemptedAt: Date;
      }[] = [];

      for (let i = 0; i < attemptCount; i += 1) {
        const question = pool[(i + Math.floor(rng() * pool.length)) % pool.length];
        if (!question.options.length) continue;
        const correctOpt = question.options.find((o) => o.isCorrect) ?? question.options[0];
        const wrongOpts = question.options.filter((o) => !o.isCorrect);
        const isCorrect = wrongOpts.length === 0 ? true : rng() < seed.accuracyRate;
        const chosenOpt = isCorrect
          ? correctOpt
          : wrongOpts[Math.floor(rng() * wrongOpts.length)];

        const offsetDays = Math.floor(rng() * Math.max(1, seed.daysSinceSignup));
        const attemptedAt = new Date(
          now.getTime() - offsetDays * 86_400_000 - Math.floor(rng() * 50_000_000),
        );

        attemptData.push({
          userId: user.id,
          questionId: question.id,
          selectedOptionId: chosenOpt.id,
          isCorrect,
          elapsedSeconds: 6 + Math.floor(rng() * 32),
          attemptedAt,
        });
      }

      if (attemptData.length > 0) {
        await prisma.questionAttempt.createMany({ data: attemptData });
        totalQuestionAttemptsCreated += attemptData.length;
      }
    }

    // Create 1 realistic MockAttempt for ~72% of users
    const mockExams = targetLevel.mockExams.filter((m) => m.questions.length > 0);
    if (mockExams.length > 0 && rng() < 0.72) {
      const mock = mockExams[Math.floor(rng() * mockExams.length)];
      const isSubmitted = rng() < 0.88;
      const startedAt = new Date(
        now.getTime() - Math.floor(rng() * Math.max(1, seed.daysSinceSignup - 1)) * 86_400_000 - 3_600_000,
      );
      const submittedAt = isSubmitted
        ? new Date(startedAt.getTime() + (8 + Math.floor(rng() * 16)) * 60_000)
        : null;

      let correctAnswers = 0;
      const mockAnswerPayloads: {
        questionId: string;
        selectedOptionId: string;
        isCorrect: boolean;
      }[] = [];

      const answeredSlice = isSubmitted
        ? mock.questions
        : mock.questions.slice(0, Math.max(1, Math.floor(mock.questions.length / 2)));

      for (const mq of answeredSlice) {
        const opts = mq.question.options;
        if (!opts.length) continue;
        const correctOpt = opts.find((o) => o.isCorrect) ?? opts[0];
        const wrongOpts = opts.filter((o) => !o.isCorrect);
        const isCorrect = wrongOpts.length === 0 ? true : rng() < seed.accuracyRate;
        if (isCorrect) correctAnswers += 1;
        const chosenOpt = isCorrect
          ? correctOpt
          : wrongOpts[Math.floor(rng() * wrongOpts.length)];
        mockAnswerPayloads.push({
          questionId: mq.questionId,
          selectedOptionId: chosenOpt.id,
          isCorrect,
        });
      }

      const score =
        isSubmitted && mock.questions.length > 0
          ? Math.round((correctAnswers / mock.questions.length) * 100)
          : null;

      await prisma.mockAttempt.create({
        data: {
          userId: user.id,
          mockExamId: mock.id,
          status: isSubmitted ? AttemptStatus.SUBMITTED : AttemptStatus.IN_PROGRESS,
          startedAt,
          submittedAt,
          score,
          createdAt: startedAt,
          answers: {
            create: mockAnswerPayloads.map((ans) => ({
              questionId: ans.questionId,
              selectedOptionId: ans.selectedOptionId,
              isCorrect: ans.isCorrect,
              updatedAt: submittedAt ?? startedAt,
            })),
          },
        },
      });
      totalMockAttemptsCreated += 1;
    }

    createdUsers += 1;
  }

  console.log(`\n✅ Community Users Seed Completed!`);
  console.log(`- Created new users: ${createdUsers}`);
  console.log(`- Skipped existing emails: ${skippedUsers}`);
  console.log(`- Completed study tasks seeded: ${totalTasksCompleted}`);
  console.log(`- Practice attempts seeded: ${totalQuestionAttemptsCreated}`);
  console.log(`- Mock exam attempts seeded: ${totalMockAttemptsCreated}`);

  await inspectDatabase();
}

main()
  .catch((err) => {
    console.error("❌ Seeding failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    if (seedPrisma) {
      await seedPrisma.$disconnect();
    }
  });
