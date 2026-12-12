import { LandingContent } from "@/components/landing-content";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const FALLBACK_EXAMS = [
  {
    id: "fallback-jlpt",
    code: "JLPT",
    name: "Japanese Language Proficiency Test",
    language: "Japanese",
    description: "Official Japanese proficiency certification from N5 to N1.",
    officialUrl: "https://www.jlpt.jp/e/",
    levels: ["N5", "N4", "N3", "N2", "N1"].map((code, idx) => ({
      id: `fallback-jlpt-${code}`,
      code,
      sections: [
        { code: "VOC", name: "Vocabulary", skill: "VOCABULARY" },
        { code: "GRAM", name: "Grammar & Reading", skill: "GRAMMAR" },
        { code: "LIST", name: "Listening", skill: "LISTENING" },
      ].slice(0, idx >= 0 ? 3 : 2),
    })),
  },
  {
    id: "fallback-dele",
    code: "DELE",
    name: "Diplomas de Español como Lengua Extranjera",
    language: "Spanish",
    description: "Instituto Cervantes Spanish proficiency certification from A1 to C2.",
    officialUrl: "https://examenes.cervantes.es/es",
    levels: ["A1", "A2", "B1", "B2", "C1", "C2"].map((code) => ({
      id: `fallback-dele-${code}`,
      code,
      sections: [
        { code: "READ", name: "Reading", skill: "READING" },
        { code: "LIST", name: "Listening", skill: "LISTENING" },
        { code: "WRIT", name: "Writing", skill: "WRITING" },
      ],
    })),
  },
  {
    id: "fallback-dalf",
    code: "DALF",
    name: "Diplôme Approfondi de Langue Française",
    language: "French",
    description: "Advanced academic French certification for C1 and C2.",
    officialUrl: "https://www.france-education-international.fr/",
    levels: ["C1", "C2"].map((code) => ({
      id: `fallback-dalf-${code}`,
      code,
      sections: [
        { code: "READ", name: "Comprehension", skill: "READING" },
        { code: "WRIT", name: "Production", skill: "WRITING" },
      ],
    })),
  },
];

export default async function HomePage() {
  let exams = FALLBACK_EXAMS;
  let featuredQuestion: {
    examName: string;
    levelCode: string;
    prompt: string;
    options: { id: string; text: string }[];
  } | null = null;

  try {
    const dbExams = await prisma.exam.findMany({
      include: {
        levels: {
          orderBy: { sortOrder: "asc" },
          include: { sections: { orderBy: { sortOrder: "asc" } } },
        },
      },
      orderBy: { code: "asc" },
    });
    if (dbExams.length > 0) {
      exams = dbExams;
    }

    const sample = await prisma.question.findFirst({
      where: { examLevel: { exam: { code: "JLPT" }, code: "N5" }, isOfficial: false },
      orderBy: { slug: "asc" },
      include: {
        examLevel: { include: { exam: true } },
        options: { orderBy: { sortOrder: "asc" }, select: { id: true, content: true } },
      },
    });

    if (sample) {
      featuredQuestion = {
        examName: sample.examLevel.exam.name,
        levelCode: sample.examLevel.code,
        prompt: typeof sample.prompt === "object" && sample.prompt !== null && "text" in sample.prompt
          ? String(sample.prompt.text)
          : "Choose the best answer.",
        options: sample.options.map((option) => ({
          id: option.id,
          text: typeof option.content === "object" && option.content !== null && "text" in option.content
            ? String(option.content.text)
            : "Practice option",
        })),
      };
    }
  } catch {
    // Render landing page cleanly with fallback exam catalog if DB is temporarily unreachable
  }

  return <LandingContent exams={exams} featuredQuestion={featuredQuestion} />;
}
