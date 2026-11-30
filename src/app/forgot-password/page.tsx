import { AuthForm } from "@/components/auth-form";
import { AuthLayout } from "@/components/auth-layout";

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      eyebrow="ACCOUNT ACCESS"
      title="A secure link to get back in."
      description="Reset links expire after 30 minutes and can only be used once."
      watermark="あ"
    >
      <AuthForm mode="forgot" />
    </AuthLayout>
  );
}
