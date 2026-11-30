import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthLayout } from "@/components/auth-layout";
import { auth, googleSignInEnabled } from "@/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const session = await auth();
  if (session) redirect("/dashboard");

  return (
    <AuthLayout
      eyebrow="YOUR NEXT CHAPTER"
      title="A language goal worth showing up for."
      description="Make a small, steady progress towards something meaningful"
      tags="話す · hablar · parler"
      watermark="あ"
    >
      <AuthForm mode="login" googleEnabled={googleSignInEnabled} />
    </AuthLayout>
  );
}
